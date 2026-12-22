import type { SourceDocument } from "@/lib/types";

export const softwareAccessSop: SourceDocument = {
  id: "software-access",
  title: "Software Installation & Access Request SOP",
  filename: "software-installation-access-sop.md",
  kind: "preloaded",
  summary:
    "Request, approve, and install software, and grant access to shared drives, mailboxes, and apps.",
  text: `# Software Installation & Access Request SOP

Owner: IT Service Desk
Applies to: Managed Windows and macOS laptops
Last reviewed: March 2026

## Purpose
This SOP covers requests to install software, obtain a license, and gain access to a shared drive, mailbox, or business application. Managed laptops do not allow users to install unapproved software themselves.

## Standard software that does not need a new request
These apps are already approved and available in Company Portal:
- Microsoft 365 apps, including Outlook, Teams, Word, Excel, and OneNote
- GlobalProtect VPN
- Company Portal
- Password manager
- Approved PDF reader
- Zoom for users whose department already has licenses

If Company Portal shows the app, the user should install it from there. The service desk does not install a second copy from the public web.

## Request new or licensed software
1. The user opens a ticket and names the software, the business reason, and whether a paid license is required.
2. The manager approves paid software and any tool that stores company data.
3. Endpoint Engineering checks the software against the approved list.
4. If the software is approved, the service desk assigns the license and makes the app available in Company Portal.
5. The user installs the app from Company Portal and reboots if asked.
6. If the software is not approved, Endpoint Engineering offers an approved alternative or starts a security review. A review can take several days. Do not install a trial to "hold the user over".

## Software install failed from Company Portal
1. Confirm the laptop is online and compliant in Company Portal.
2. Ask the user to sync the device in Company Portal, then retry the install.
3. Reboot and retry once.
4. Confirm there is at least 10 GB of free disk space.
5. On macOS, confirm the user approved any system prompt.
6. If the install still fails, collect the Company Portal error and the app name, then escalate to Endpoint Engineering.

## Administrator rights
Standard users do not receive permanent local administrator rights.
1. If an installer asks for an administrator password, stop. The software is probably not approved.
2. Temporary elevation is available only for a named, approved task and expires automatically.
3. The service desk does not share the local administrator password in chat or email.
4. Repeated requests for administrator rights are a sign the software should be packaged and published in Company Portal.

## Shared drive access
1. The user names the folder path or the share name, such as \\\\files.northline.example\\Finance.
2. The data owner or the owner's manager approves access. The service desk cannot approve access to another team's files.
3. After approval, Identity adds the user to the matching Active Directory group.
4. Access can take up to 30 minutes to apply. The user should sign out and sign back in.
5. On VPN, the user opens the path from File Explorer or Finder. Guest Wi-Fi cannot reach file shares.
6. If access is denied after a group change, confirm the exact path and whether the user is on VPN or the corporate network.

## Shared mailbox access
1. The mailbox owner approves the request.
2. Identity grants Full Access or Send As, as requested. These are different rights.
3. In Outlook, the mailbox can take an hour to appear. Restarting Outlook usually helps.
4. The service desk does not give out a shared mailbox password.

## Business application access
1. The user names the application, such as the finance system or the CRM, and the role they need.
2. The application owner approves the role.
3. Identity or the application owner grants access. The service desk records the approval on the ticket.
4. If the user can sign in but cannot see the expected records, the role is wrong. Send the ticket back to the application owner rather than granting a broader role.

## License already assigned but app will not activate
1. Confirm the user is signed in to Microsoft 365 with the corporate account.
2. Sign out of the app, sign back in, and reboot.
3. Check that the license is assigned in the admin center.
4. If activation still fails, escalate with a screenshot of the activation error.

## What the service desk must not do
- Install software from a USB drive or a personal download link
- Bypass management to "just get the user working"
- Grant shared-drive access without data-owner approval
- Reuse another employee's license

## Escalate when
Escalate to Endpoint Engineering for failed Company Portal installs, packaging requests, and unapproved software reviews. Escalate to Identity for group membership, shared mailboxes, and application roles that did not apply after the documented wait.
`,
};
