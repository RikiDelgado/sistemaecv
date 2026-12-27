import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Transform } from 'node:stream';

export function mountNexor(app) {
    if (process.env.NEXOR_ENABLED !== 'true') return;

    const directory = fileURLToPath(
        new URL('../../../nexor/', import.meta.url)
    );

    const port = 3101;
    const limit = 4 * 1024 * 1024;
    let child;
    let attempts = 0;
    let stopped = false;

    const credentials = {
        DATABASE_URL: process.env.NEXOR_DATABASE_URL,
        ADMIN_PASSWORD: process.env.NEXOR_ADMIN_PASSWORD,
        SESSION_SECRET: process.env.NEXOR_SESSION_SECRET,
        SHOP_WHATSAPP: process.env.NEXOR_SHOP_WHATSAPP
    };

    let configured = false;

    try {
        const db = new URL(credentials.DATABASE_URL);

        configured =
            ['postgresql:', 'postgres:'].includes(db.protocol) &&
            db.pathname === '/nexor' &&
            db.username === 'nexor_app' &&
            !!db.password &&
            db.searchParams.get('sslmode') === 'verify-full' &&
            credentials.ADMIN_PASSWORD?.length >= 12 &&
            credentials.SESSION_SECRET?.length >= 32;
    } catch {}

    function start() {
        if (!configured || stopped || attempts >= 5) return;

        attempts++;

        const env = {
            NODE_ENV: 'production',
            NEXT_TELEMETRY_DISABLED: '1'
        };

        for (const key of [
            'PATH', 'Path', 'HOME', 'USERPROFILE',
            'SYSTEMROOT', 'SystemRoot', 'TEMP', 'TMP',
            'TMPDIR', 'NODE_EXTRA_CA_CERTS', 'LANG',
            'SSL_CERT_FILE', 'SSL_CERT_DIR'
        ]) {
            if (process.env[key]) env[key] = process.env[key];
        }

        for (const [key, value] of Object.entries(credentials)) {
            if (value !== undefined) env[key] = value;
        }

        child = spawn(process.execPath, [
            path.join(directory, 'node_modules', 'next', 'dist', 'bin', 'next'),
            'start',
            '--hostname', '127.0.0.1',
            '--port', String(port)
        ], {
            cwd: directory,
            env,
            stdio: 'inherit',
            windowsHide: true
        });

        child.on('error', () => {
            console.error('NEXOR no pudo iniciarse');
        });

        child.on('close', () => {
            if (!stopped && attempts < 5) {
                setTimeout(start, 5000 * attempts).unref();
            }
        });
    }

    start();

    function stop() {
        stopped = true;
        child?.kill();
    }

    process.once('exit', stop);

    for (const signal of ['SIGTERM', 'SIGINT']) {
        process.once(signal, () => {
            stop();
            process.exit(0);
        });
    }

    app.use((req, res, next) => {
        const pathname = req.url.split('?')[0];

        if (pathname !== '/nexor' &&
            !pathname.startsWith('/nexor/')) {
            return next();
        }

        if (!configured) {
            return res.status(503).json({
                error: 'NEXOR no configurado'
            });
        }

        if (Number(req.headers['content-length'] || 0) > limit) {
            return res.status(413).end();
        }

        const headers = {};

        for (const key of [
            'accept', 'accept-language', 'content-type',
            'content-length', 'origin', 'user-agent',
            'if-none-match', 'if-modified-since', 'range'
        ]) {
            if (req.headers[key]) headers[key] = req.headers[key];
        }

        headers.host = req.headers.host;
        headers['x-forwarded-host'] = req.headers.host;
        headers['x-forwarded-proto'] = req.protocol;
        headers['x-real-ip'] = req.ip;
        headers['x-forwarded-for'] = req.ip;

        const cookies = (req.headers.cookie || '')
            .split(';')
            .map(x => x.trim())
            .filter(x => x.startsWith('nexor_admin='));

        if (cookies.length === 1) {
            headers.cookie = cookies[0];
        }

        const proxy = http.request({
            hostname: '127.0.0.1',
            port,
            path: req.url,
            method: req.method,
            headers
        }, upstream => {
            const responseHeaders = { ...upstream.headers };

            for (const key of [
                'connection', 'keep-alive',
                'transfer-encoding', 'upgrade',
                'trailer', 'te',
                'proxy-authenticate', 'proxy-authorization'
            ]) {
                delete responseHeaders[key];
            }

            if (responseHeaders['set-cookie']) {
                responseHeaders['set-cookie'] =
                    responseHeaders['set-cookie'].filter(
                        c => c.startsWith('nexor_admin=') &&
                            /;\s*Path=\/nexor(?:;|$)/i.test(c)
                    );
            }

            res.writeHead(upstream.statusCode, responseHeaders);

            upstream.on('error', () => res.destroy());
            upstream.pipe(res);
        });

        proxy.setTimeout(30000, () => proxy.destroy());

        proxy.on('error', () => {
            if (!res.headersSent) {
                res.status(503).json({
                    error: 'NEXOR temporalmente no disponible'
                });
            }
        });

        let received = 0;

        const limiter = new Transform({
            transform(chunk, encoding, callback) {
                received += chunk.length;
                if (received > limit) {
                    return callback(new Error('body-limit'));
                }
                callback(null, chunk);
            }
        });

        limiter.on('error', () => {
            if (!res.headersSent) res.status(413).end();
            proxy.destroy();
            req.resume();
        });

        req.on('aborted', () => proxy.destroy());

        res.on('close', () => {
            if (!res.writableEnded) proxy.destroy();
        });

        req.pipe(limiter).pipe(proxy);
    });
}
