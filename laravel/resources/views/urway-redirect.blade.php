<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Secure payment</title>
    <style>
        body{display:grid;min-height:100vh;margin:0;place-items:center;background:#111622;color:#e6eaf2;font:16px system-ui,sans-serif}
        main{text-align:center}button{margin-top:18px;padding:12px 20px;border:0;border-radius:9px;background:#6553df;color:#fff;font:inherit;cursor:pointer}
    </style>
</head>
<body>
    <main>
        <p>جارٍ تحويلك إلى صفحة الدفع الآمنة من يورباي…</p>
        <form id="urway-payment" method="post" action="{{ $paymentUrl }}">
            <button type="submit">متابعة إلى الدفع</button>
        </form>
    </main>
    <script nonce="{{ $cspNonce }}">document.getElementById('urway-payment').submit();</script>
</body>
</html>
