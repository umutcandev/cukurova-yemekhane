import { lookup } from "node:dns/promises";
import nodemailer, { type Transporter } from "nodemailer";
import type { OutgoingEmail } from "./types.js";

/**
 * Gönderimler arası minimum boşluk. Sayaç modül seviyesinde tutulur:
 * rate limit KANALLAR ARASI ortaktır, yoksa iki kanal aynı anda Gmail'in
 * limitine yüklenir ve ikisi birden susturulur.
 */
const SEND_INTERVAL_MS = 200;
let lastSentAt = 0;

async function throttle() {
    const wait = SEND_INTERVAL_MS - (Date.now() - lastSentAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastSentAt = Date.now();
}

export interface Mailer {
    send(email: OutgoingEmail): Promise<void>;
}

const SMTP_HOST = "smtp.gmail.com";
const SMTP_PORT = 587;

/**
 * Bağlantı kurulamadığında (mail reddi değil) aynı e-posta bu aralıklarla
 * yeniden denenir. Koşu günde bir kez çalıştığı için birkaç saniyelik bir ağ
 * ya da DNS aksaklığı o günün bütün bildirimlerini düşürmemeli.
 */
const RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
const CONNECTION_ERRORS = new Set(["ESOCKET", "ECONNECTION", "ETIMEDOUT", "EDNS"]);

function isConnectionError(err: unknown): boolean {
    const code = (err as { code?: string } | null)?.code;
    return typeof code === "string" && CONNECTION_ERRORS.has(code);
}

/**
 * Gmail'i yalnızca IPv4 üzerinden çözer. Nodemailer kendi resolver'ında IPv6
 * adreslerini de listeye katıp aralarından rastgele seçiyor; container'da
 * IPv6 rotası olmadığından o adres seçilince ENETUNREACH alınıyordu
 * (4 Kasım ve 4 Aralık koşuları). TLS doğrulaması `tls.servername` ile yine
 * smtp.gmail.com sertifikasına karşı yapılır.
 */
async function resolveSmtpAddress(): Promise<string> {
    const addresses = await lookup(SMTP_HOST, { family: 4, all: true });
    if (addresses.length === 0) {
        throw Object.assign(new Error(`${SMTP_HOST} için IPv4 adresi bulunamadı`), {
            code: "EDNS",
        });
    }
    return addresses[Math.floor(Math.random() * addresses.length)].address;
}

export function createMailer(opts: {
    user: string;
    pass: string;
    dryRun: boolean;
}): Mailer {
    // Dry run'da transporter hiç kurulmaz: yanlışlıkla gerçek gönderim
    // yapılamayacağını yapı garanti etsin, bir if'e güvenmesin.
    if (opts.dryRun) {
        return { async send() {} };
    }

    let transporter: Transporter | null = null;
    // Bir e-postanın bütün denemeleri bağlantı hatasıyla tükenirse sunucu
    // gerçekten erişilemez demektir; kalanlar hiç denenmeden düşsün ki koşu
    // Coolify'ın görev zaman aşımına (300 sn) takılmasın. Gönderim kaydı
    // yazılmadığı için bu kullanıcılar elle yeniden çalıştırmada yakalanır.
    let unreachableError: unknown = null;

    async function getTransporter(): Promise<Transporter> {
        if (!transporter) {
            transporter = nodemailer.createTransport({
                host: await resolveSmtpAddress(),
                port: SMTP_PORT,
                secure: false,
                auth: { user: opts.user, pass: opts.pass },
                tls: { servername: SMTP_HOST },
                // Varsayılan 2 dk; paket düşen bir ağda tek deneme koşunun
                // tamamını yiyebilir.
                connectionTimeout: 10_000,
                greetingTimeout: 10_000,
            });
        }
        return transporter;
    }

    return {
        async send(email) {
            if (unreachableError) throw unreachableError;

            for (let attempt = 0; ; attempt++) {
                await throttle();
                try {
                    const current = await getTransporter();
                    await current.sendMail({
                        from: `"Çukurova Yemekhane" <${opts.user}>`,
                        to: email.to,
                        subject: email.subject,
                        html: email.html,
                    });
                    return;
                } catch (err) {
                    if (!isConnectionError(err)) throw err;
                    const delay = RETRY_DELAYS_MS[attempt];
                    if (delay === undefined) {
                        unreachableError = err;
                        throw err;
                    }

                    // Sıradaki denemede adres yeniden çözülsün: aynı IP'ye
                    // tekrar tekrar gitmenin anlamı yok.
                    transporter?.close();
                    transporter = null;
                    console.warn(
                        `   ↻ SMTP bağlantısı kurulamadı (${(err as Error).message}), ${delay / 1000} sn sonra tekrar denenecek`
                    );
                    await new Promise((r) => setTimeout(r, delay));
                }
            }
        },
    };
}
