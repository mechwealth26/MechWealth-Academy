# WhatsApp webhook

`app/webhook/route.ts` exposes `GET` and `POST` at `https://mechwealth.com/webhook`. This is a server endpoint, not a website page. The existing GoDaddy Node.js application can run it; FTP/static hosting cannot execute this handler.

## Required runtime settings

Enter the following under the existing GoDaddy app's **Settings → Secrets**, separately for **Preview** and **Publish** as needed. Do not put real values in this document, commit them to GitHub, prefix them with `NEXT_PUBLIC_`, or send them in chat.

| Name | Value to obtain or set |
| --- | --- |
| `WHATSAPP_VERIFY_TOKEN` | An owner-chosen private verification value; enter exactly the same value in Meta's webhook Verify Token field. |
| `WHATSAPP_APP_SECRET` | The actual App Secret of the Meta app sending these events. This is different from the verification token. |
| `WHATSAPP_ACCESS_TOKEN` | The valid WhatsApp Cloud API access token authorized to send for the configured business number. |
| `WHATSAPP_PHONE_NUMBER_ID` | That business number's numeric Meta phone-number ID, not the displayed phone number. |

Missing configuration returns HTTP 503 and sends nothing. GET with the correct configured verification token, `hub.mode=subscribe` and a nonempty `hub.challenge` returns the challenge with HTTP 200; incorrect verification returns 403. All POST events require a valid `X-Hub-Signature-256` calculated from the exact raw request body using the Meta App Secret. Invalid signatures return 401 before JSON parsing or outbound requests. These mechanisms follow [Meta's webhook verification and payload validation guidance](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/).

## Activation

1. Configure the four settings above. For an existing integration, keep its verification token and check that the phone-number ID belongs to the business number linked from the site. Save the Meta App Secret in GoDaddy Secrets before deploying the signed handler.
2. Check the preview and production releases. Opening the configured endpoint without verification parameters should return 403. A 503 indicates missing configuration for that request. Neither check validates outbound delivery.
3. In the MechWealth app's WhatsApp production setup, check the callback URL above and the `messages` subscription. Confirm the business account is connected to this app. The Meta dashboard limits unpublished apps to dashboard test webhooks. Review publication requirements, including the privacy URL, and obtain owner approval before publishing the app.
4. After activation, use a separate WhatsApp account to send a greeting and select a language, course or service. Check the actual response on the device. An accepted API request alone does not prove delivery.

## Behaviour and limitations

- Signed text and interactive button/list replies for the configured number are processed in batches. Failed delivery receipts produce a warning with the numeric error code when supplied. Receipts never trigger a reply. See [Meta's messages reference](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages).
- Course Yes buttons identify their course by slug and return the published lesson titles with a link to request details. Earlier Yes buttons shared an ID across courses and services, so they offer a course picker and the enquiry link.
- Unrecognised text opens the English, Hindi and Kannada language chooser. The main menu offers courses, services and enquiries. Course and service details use the website's English catalog. The enquiry action links to the contact page. The bot does not book appointments.
- Events with no numeric `from` value are ignored. Newer WhatsApp username/business-scoped identifiers are not implemented. [Meta documents that phone-number-only integrations cannot process users whose phone numbers are unavailable](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages).
- Outbound requests time out after 10 seconds. Rejection or network failure returns 502. Warnings contain a failure label and, when available, the HTTP status. Message contents, phone numbers, tokens and provider responses are excluded from these logs.
- Each server process remembers language choices and message IDs for 30 minutes, with up to 1,000 records per cache. Expired entries are removed on incoming events. Failed sends can be retried. Restarts, multiple workers, eviction or uncertain delivery can still lead to repeated replies.
- The supplied Graph API version remains `v21.0`. [Meta's version table](https://developers.facebook.com/docs/graph-api/changelog/versions/) lists its Graph API availability through **21 January 2027**. Upgrade and retest before that date; no unsupported latest-version assumption was used.

## Safe checks

Run `npm run test:unit -- tests/whatsappWebhook.test.ts`. Every outbound request in that test file is mocked and all credentials/phone identifiers are fictitious. It checks verification, missing settings, signature tampering, malformed payloads, batches, ignored events, error handling and absence of payload logging.

For a deployed but unconfigured endpoint, opening `/webhook` or posting an unsigned `{}` should return **503 Webhook not configured**, not a page or a 404. After configuration, an unsigned POST should return **401 Invalid signature**. Neither check sends a WhatsApp message. End-to-end sending requires a separately approved controlled test after the owner has supplied settings.
