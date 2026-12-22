import type { SourceDocument } from "@/lib/types";

export const passwordMfaSop: SourceDocument = {
  id: "password-mfa",
  title: "Password Reset & MFA / Active Directory SOP",
  filename: "password-reset-mfa-ad-sop.md",
  kind: "preloaded",
  summary:
    "Verify identity, reset Active Directory passwords, unlock accounts, and recover or re-enroll MFA.",
  text: `# Password Reset & MFA / Active Directory SOP

Owner: Identity & Access
Applies to: Employees and contractors with a northline.example account
Last reviewed: March 2026

## Purpose
This SOP covers forgotten passwords, locked Active Directory accounts, expired passwords, and MFA devices that were lost, replaced, or never enrolled. The service desk may reset a password only after identity verification.

## Identity verification
Never reset a password from an email request alone.
1. Call the user back on the phone number already stored in the HR directory, or verify them in person with a manager present.
2. Confirm full name, employee ID, department, and manager name.
3. Ask one additional fact that is not printed on the badge, such as the laptop asset tag or the office floor.
4. If the caller cannot be verified, do not reset the password. Offer a manager-sponsored ticket instead.
5. Record the verification method on the ticket.

## Self-service password reset
Direct users here first when they still have MFA.
1. Go to https://password.northline.example from a browser, not from a link in an email.
2. Enter the corporate email and complete the MFA prompt.
3. Choose a new password that meets the policy below.
4. Wait two minutes, then sign in to the laptop and to Microsoft 365.
5. If self-service fails because MFA is unavailable, continue with a service-desk reset.

## Password policy
- At least 14 characters
- A mix of upper case, lower case, number, and symbol
- Cannot reuse the last 10 passwords
- Cannot contain the user's name or employee ID
- Expires every 180 days for standard accounts
- Privileged admin accounts expire every 90 days

## Service-desk password reset in Active Directory
1. Verify identity using the steps above.
2. Open Active Directory Users and Computers and find the account by employee ID, not by display name alone.
3. Confirm the account is the standard user account. Do not reset a privileged admin account from this SOP; escalate those to Identity Engineering.
4. Right-click the account, choose Reset Password, and set a temporary password that meets policy.
5. Check "User must change password at next logon".
6. If the account is locked, check "Unlock the user's account".
7. Tell the user the temporary password by phone. Never send it by email or chat.
8. Ask the user to sign in, set a private password, and confirm Microsoft 365 works.
9. Document the reset on the ticket and close it only after the user confirms access.

## Locked account
An account locks after 8 failed sign-in attempts within 15 minutes.
1. Verify identity.
2. Unlock the account in Active Directory. A lockout does not always require a password reset.
3. Ask the user to wait two minutes for domain controllers to sync.
4. If the account locks again immediately, a phone, tablet, or old laptop is retrying a stale password. Have the user update saved passwords on every device, including Wi-Fi profiles and email apps.
5. If lockouts continue, check the security log for the source computer and escalate to Identity.

## Expired password
1. If the user can still sign in to the laptop, they can press Ctrl+Alt+Delete and choose Change a password.
2. If the laptop is offline, connect to VPN or bring it to the office so the new password can reach Active Directory.
3. After the password change, lock and unlock the laptop so cached credentials update.
4. Update the password on the phone mail app. A stale phone password is the most common cause of a new lockout.

## MFA enrollment for a new or reset device
The standard MFA methods are the Microsoft Authenticator app and a hardware security key. SMS is allowed only as a temporary backup.
1. The user signs in at https://aka.ms/mfasetup with the corporate account.
2. Add Microsoft Authenticator and scan the QR code.
3. Approve the test prompt.
4. Add a backup method: a second phone, a security key, or a temporary SMS number.
5. Remove old phones from the MFA list after the new device works.
6. If the user cannot sign in far enough to open the MFA page, the service desk must issue a Temporary Access Pass.

## Temporary Access Pass
1. Verify identity.
2. In the Entra admin center, open the user and create a Temporary Access Pass that lasts 60 minutes and can be used once.
3. Read the pass to the user by phone.
4. The user signs in with the pass and immediately enrolls Authenticator.
5. Confirm the old methods still listed are expected, then remove lost devices.

## Lost phone or stolen MFA device
1. Treat this as a security event if the phone was stolen. Follow the Phishing & Security Incident Playbook for device loss.
2. Verify identity.
3. Revoke the lost Authenticator registration and any SMS number that lived on that phone.
4. Issue a Temporary Access Pass and re-enroll MFA on the replacement device.
5. Ask the user to change the account password if the phone was unlocked or the password was saved on it.
6. Confirm sign-in logs show no unexpected locations.

## MFA prompt never arrives
1. Confirm the phone has a network connection and Authenticator notifications are allowed.
2. Open Authenticator and pull to refresh. A queued prompt often appears there.
3. Check that the phone clock is automatic.
4. If the user recently changed phones, the old registration is still the default method. Use a Temporary Access Pass and re-enroll.
5. Do not disable MFA to "make login easier". MFA is required for VPN, email, and the password portal.

## Contractor and shared accounts
Contractors follow the same verification rules. Shared mailbox passwords are not reset by the service desk; the mailbox owner opens a ticket. Never create a shared password in chat.

## Escalate when
Escalate to Identity Engineering for privileged accounts, suspected account takeover, repeated lockouts from unknown hosts, or a user who fails verification. Escalate stolen-device cases to Security Operations as well.
`,
};
