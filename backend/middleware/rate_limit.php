<?php
// Simple rate limiting middleware using file-based storage
// For production, consider using Redis or a database table

function checkRateLimit(string $identifier, int $maxRequests = 60, int $windowSeconds = 60): bool {
    $rateLimitDir = __DIR__ . '/../cache/rate_limit';
    if (!is_dir($rateLimitDir)) {
        mkdir($rateLimitDir, 0755, true);
    }
    
    $file = $rateLimitDir . '/' . md5($identifier) . '.json';
    $now = time();
    $windowStart = $now - $windowSeconds;
    
    $data = ['requests' => []];
    if (file_exists($file)) {
        $data = json_decode(file_get_contents($file), true) ?: ['requests' => []];
    }
    
    // Clean old requests outside the window
    $data['requests'] = array_filter($data['requests'], fn($t) => $t > $windowStart);
    
    // Check if limit exceeded
    if (count($data['requests']) >= $maxRequests) {
        return false;
    }
    
    // Add current request
    $data['requests'][] = $now;
    file_put_contents($file, json_encode($data));
    
    return true;
}

function getClientIdentifier(): string {
    // Try to get real IP behind proxy
    $headers = ['HTTP_X_FORWARDED_FOR', 'HTTP_CLIENT_IP', 'HTTP_X_REAL_IP', 'REMOTE_ADDR'];
    foreach ($headers as $header) {
        $ip = $_SERVER[$header] ?? '';
        if (!empty($ip) && filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return $ip;
        }
    }
    return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

function requireRateLimit(int $maxRequests = 60, int $windowSeconds = 60): void {
    $identifier = getClientIdentifier();
    if (!checkRateLimit($identifier, $maxRequests, $windowSeconds)) {
        http_response_code(429);
        header('Retry-After: ' . $windowSeconds);
        echo json_encode(['error' => 'Too many requests. Please try again later.']);
        exit;
    }
}
