<?php
// Φόρμα ραντεβού. Στέλνει email στο ιατρείο και δεν αποθηκεύει τίποτα.
declare(strict_types=1);

const TO = 'tsolakiskos@gmail.com'; // εδώ φτάνουν τα αιτήματα ραντεβού
const FROM = 'info@tsolakisbraces.gr'; // πρέπει να είναι διεύθυνση του ίδιου domain, αλλιώς πάει στα ανεπιθύμητα

header('X-Robots-Tag: noindex');
$json = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function finish(bool $ok, int $code, bool $json): never
{
    http_response_code($code);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok]);
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    $text = $ok ? 'Το λάβαμε. Θα σας καλέσουμε.' : 'Το αίτημα δεν στάλθηκε. Καλέστε μας στο 2410 533 198 (Λάρισα) ή στο 24910 28003 (Φάρσαλα).';
    echo '<!DOCTYPE html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ραντεβού</title><body style="font:20px/1.5 sans-serif;margin:12vh auto;max-width:30em;padding:0 20px"><p>' . $text . '</p><p><a href="index.html">Αρχική</a></p>';
    exit;
}

function field(string $key, int $max): string
{
    $v = $_POST[$key] ?? '';
    if (!is_string($v)) {
        return '';
    }
    $v = trim(preg_replace('/[\x00-\x09\x0B-\x1F\x7F]/', ' ', $v) ?? '');
    return mb_substr($v, 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: epikoinonia.html', true, 303);
    exit;
}
if (field('website', 10) !== '') { // παγίδα για bots
    finish(true, 200, $json);
}

$name = str_replace("\n", ' ', field('name', 80));
$tel = str_replace("\n", ' ', field('tel', 20));
$place = field('place', 20);
$who = field('who', 20);
$msg = field('msg', 600);
$digits = preg_replace('/\D/', '', preg_replace('/^\s*(\+|00)30/', '', $tel) ?? '');

if (mb_strlen($name) < 2 || strlen((string) $digits) !== 10
    || !in_array($place, ['Λάρισα', 'Φάρσαλα'], true)
    || !in_array($who, ['Παιδί', 'Έφηβος', 'Ενήλικας'], true)) {
    finish(false, 422, $json);
}

$subject = mb_encode_mimeheader("Ραντεβού: $name, $place", 'UTF-8', 'B'); // σπάει τα μεγάλα θέματα όπως ορίζει το πρότυπο
$body = "Όνομα: $name\nΤηλέφωνο: $tel\nΙατρείο: $place\nΓια: $who\n\nΠότε βολεύει:\n" . ($msg !== '' ? $msg : '-') . "\n";
$headers = ['From' => FROM, 'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=UTF-8', 'Content-Transfer-Encoding' => 'base64'];
$ok = mail(TO, $subject, chunk_split(base64_encode($body)), $headers);
finish($ok, $ok ? 200 : 500, $json);
