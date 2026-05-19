<?php
try {
  $pdo = new PDO('mysql:host=localhost;dbname=carmeet_mx;charset=utf8mb4', 'root', '');
  $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $pdo->exec("ALTER TABLE events MODIFY banner_url LONGTEXT;");
  echo "ALTER OK\n";
} catch (Exception $e) {
  echo "ERROR: " . $e->getMessage() . "\n";
}
