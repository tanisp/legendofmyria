<?php
// Single operator-configured host. Never forward a visitor's URL, cookies or credentials.
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: https://lom.tanisperez.com');
header('Referrer-Policy: no-referrer');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); exit; }
$host = trim((string) @file_get_contents(dirname(__DIR__, 3).'/.lom-direct-host'));
$rooms = [];
if (preg_match('/^lom-([0-9]{1,3}-){3}[0-9]{1,3}\.sslip\.io$/D', $host)) {
    $ip = str_replace('-', '.', substr($host,4,-9));
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
        $ch = curl_init("https://$host/lom/game/api/online/session?lobbies=1");
        curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT_MS=>2500,CURLOPT_CONNECTTIMEOUT_MS=>1500,
            CURLOPT_RESOLVE=>["$host:443:$ip"],CURLOPT_FOLLOWLOCATION=>false,CURLOPT_FAILONERROR=>true]);
        $data = json_decode((string)curl_exec($ch),true);
        if (!is_array($data["lobbies"] ?? null)) { http_response_code(503); exit('{"lobbies":[]}'); }
        foreach (($data['lobbies'] ?? []) as $room) {
            if (!preg_match('/^[\w-]{12}$/D',$room['id'] ?? '') || !is_string($room['host'] ?? null) ||
                !is_int($room['players'] ?? null) || $room['players']<1 || $room['players']>=6) continue;
            $rooms[] = ['id'=>$room['id'],'host'=>$room['host'],'players'=>$room['players'],'capacity'=>6];
            if (isset($_GET['join']) && $_GET['join']===$room['id']) {
                header("Location: https://$host/lom/game/?room=".$room['id']."&listed=1", true, 302);
                exit;
            }
        }
    }
}
if (isset($_GET['join'])) {
    http_response_code(410);
    header('Content-Type: text/plain; charset=utf-8');
    exit('This lobby is no longer available. Go back and refresh Join Adventure.');
}
echo json_encode(['lobbies'=>$rooms]);
