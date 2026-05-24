<?php
// Input sanitization to prevent XSS attacks
// Note: This is a basic sanitization. For production, consider using HTML Purifier library

function sanitizeString(string $input): string {
    // Remove null bytes
    $input = str_replace(chr(0), '', $input);
    // Trim whitespace
    $input = trim($input);
    // Remove control characters except newlines and tabs
    $input = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $input);
    return $input;
}

function sanitizeHtml(string $input): string {
    // For fields that should NOT contain HTML (most text fields)
    return htmlspecialchars($input, ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function sanitizeInput(array $data, array $fieldsToSanitize): array {
    foreach ($fieldsToSanitize as $field) {
        if (isset($data[$field]) && is_string($data[$field])) {
            $data[$field] = sanitizeString($data[$field]);
            $data[$field] = sanitizeHtml($data[$field]);
        }
    }
    return $data;
}
