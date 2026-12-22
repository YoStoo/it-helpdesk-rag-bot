import type { SourceDocument } from "@/lib/types";

export const phishingPlaybook: SourceDocument = {
  id: "phishing-incident",
  title: "Phishing & Security Incident Playbook",
  filename: "phishing-security-incident-playbook.md",
  kind: "preloaded",
  summary:
    "Triage suspicious email, credential theft, malware, and lost devices, then contain and escalate.",
  text: `# Phishing & Security Incident Playbook

Owner: Security Operations
Applies to: All staff, contractors, and service-desk analysts
Last reviewed: March 2026

## Purpose
Use this playbook when someone reports a suspicious email, clicks a link, enters a password on a fake page, opens a bad attachment, finds malware, or loses a device. Speed matters more than perfect diagnosis. Contain first, then investigate.

## What counts as a security incident
- A phishing email, text, or chat that asks for a password, MFA code, or payment
- A user who clicked a link or opened an attachment from an unexpected sender
- A user who typed a corporate password into a page that was not the real sign-in site
- Unexpected MFA prompts the user did not start
- Ransomware notes, disabled security tools, or unknown remote-access software
- A lost or stolen laptop, phone, or security key
- A mailbox sending mail the user did not write

## First response for a suspicious email that was not clicked
1. Tell the user not to click links, open attachments, or reply.
2. Ask the user to report the message with the Report Phish button in Outlook. If the button is missing, forward the message as an attachment to phish@northline.example.
3. Record the sender, subject, time received, and whether anyone else received it.
4. Thank the user. Reporting is the correct action.
5. Security Operations reviews reported mail. The service desk does not need to decide whether the message is genuine.

## User clicked a link but did not enter a password
1. Tell the user to close the page and disconnect from untrusted Wi-Fi if they are off the corporate network.
2. Ask what the page requested. If it asked for a password or MFA code, treat it as credential theft.
3. Run a quick check: ask whether any download started and whether the browser showed a certificate warning.
4. Have the user report the original message.
5. Open a security ticket with the URL, time of the click, and device name.
6. If the page downloaded a file, follow "Suspicious attachment or download".

## User entered a password or approved an MFA prompt
This is credential theft until proven otherwise.
1. Tell the user to stop using the affected session.
2. Reset the password immediately using the Password Reset & MFA SOP. Do not wait for the user to "see if anything happens".
3. Revoke active sessions in the Entra admin center.
4. Review MFA methods and remove any method the user does not recognize.
5. Check recent sign-in logs for unfamiliar locations or apps.
6. Ask whether the user approved an MFA prompt they did not start. If yes, revoke sessions again after the password reset.
7. Escalate to Security Operations with the time of the entry, the URL, and the device name.
8. Warn the user that attackers often follow a stolen password with a fake "IT support" call. The real service desk will not ask for a password or MFA code.

## Suspicious attachment or download
1. Tell the user not to open the file again and not to enable macros.
2. Disconnect the laptop from Wi-Fi and Ethernet if the file was opened or if the user sees unexpected pop-ups.
3. Leave the laptop powered on unless ransomware is encrypting files. Security tools need the machine running to collect evidence.
4. Record the file name, sender, and time it was opened.
5. Escalate to Security Operations immediately. Do not try to "clean" malware with consumer tools.
6. If the user opened a file on a personal computer, still reset the corporate password if that computer had corporate email or VPN access.

## Unexpected MFA prompts
1. Tell the user to deny the prompt.
2. Treat this as a likely stolen password.
3. Reset the password, revoke sessions, and review MFA methods.
4. Escalate to Security Operations even if the user denied every prompt.

## Mailbox sending mail the user did not write
1. Reset the password and revoke sessions.
2. Check mailbox rules for new forwarding addresses or rules that delete security mail.
3. Remove unknown rules and forwarding.
4. Escalate to Security Operations. Do not delete the suspicious sent messages; they are evidence.

## Lost or stolen laptop or phone
1. Record the asset tag, serial number, last known location, and whether the device was locked.
2. For a laptop, ask Endpoint Engineering to lock or wipe the device through management.
3. For a phone that held Authenticator, revoke that MFA method and issue a Temporary Access Pass.
4. Reset the password if the device was unlocked or stored saved passwords.
5. Remind the user to report a stolen phone to the carrier.
6. Escalate to Security Operations. A lost device is an incident even if a wipe is requested.

## Ransomware or destructive malware
1. Disconnect the device from the network immediately.
2. Do not pay, negotiate, or reboot unless Security Operations says to.
3. Do not wipe the machine. Evidence and recovery keys may still be on disk.
4. Call Security Operations and the service-desk lead. This is a priority-one incident.
5. Identify other users who received the same message or file.

## What the service desk must never do
- Ask a user to read out a password or MFA code
- Tell a user to disable MFA
- Click a suspicious link to "see where it goes" on a corporate laptop
- Promise that a clicked link was harmless without a Security Operations review
- Close a credential-theft ticket before the password is reset and sessions are revoked

## Information to put on the ticket
- User name and callback number
- Device name and whether it is still on the network
- Time of the email, click, password entry, or loss
- Sender, subject, URL, or file name
- Whether a password or MFA prompt was involved
- Actions already taken: password reset, session revoke, network disconnect

## Escalate when
Escalate every credential-theft, malware, lost-device, and unexpected-MFA case to Security Operations. The service desk may close a report of an unclicked suspicious email after it is submitted with the Report Phish button and no other users are affected.
`,
};
