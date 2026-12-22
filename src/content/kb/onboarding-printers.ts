import type { SourceDocument } from "@/lib/types";

export const onboardingPrintersGuide: SourceDocument = {
  id: "onboarding-printers",
  title: "macOS & Windows Onboarding & Printer Setup Guide",
  filename: "onboarding-printer-setup.md",
  kind: "preloaded",
  summary:
    "Prepare a new Windows or Mac laptop, join it to management, and install office printers.",
  text: `# macOS & Windows Onboarding & Printer Setup Guide

Owner: Endpoint Engineering
Applies to: New hire and replacement laptops
Last reviewed: March 2026

## Purpose
Use this guide to bring a new or replacement laptop to a ready state and to install office printers. A laptop is ready when the user can sign in, open email, join VPN, and print to the floor printer.

## Before the laptop is handed over
1. Confirm the asset tag, serial number, and assigned user in the asset register.
2. Confirm the user account exists in Active Directory and MFA enrollment is scheduled.
3. Charge the laptop and have the charger, a USB-C dock if issued, and a printed welcome card ready.
4. For a replacement, confirm the old laptop is ready for backup or return.

## Windows 11 onboarding
1. Power on the laptop and connect it to Ethernet or Northline-Corp Wi-Fi.
2. At the setup screen, choose work or school account and sign in with the corporate email.
3. Complete Windows Hello with a PIN. Biometrics are optional.
4. Wait for Company Portal and device management to finish. This can take 15 to 30 minutes. Do not interrupt updates.
5. Open Company Portal and confirm the device shows as compliant.
6. Install required apps that did not arrive automatically: Microsoft 365, GlobalProtect, and the password manager.
7. Sign in to Outlook and Teams. If MFA is not enrolled, complete enrollment before the user leaves.
8. Connect VPN once from the office network to confirm the client works.
9. Rename is automatic. Do not rename the computer by hand.

## macOS onboarding
1. Power on the Mac and join Northline-Corp Wi-Fi or Ethernet.
2. Sign in with the corporate Apple setup flow when prompted. Managed Macs enroll in device management during Setup Assistant.
3. Create a local unlock password. FileVault starts automatically on managed Macs; confirm it is on in System Settings > Privacy & Security.
4. Wait for Company Portal or the management agent to install required apps: Microsoft 365, GlobalProtect, and the password manager.
5. Approve any system-extension prompts for VPN and security tools.
6. Sign in to Outlook and Teams and complete MFA enrollment if needed.
7. Connect VPN once and open https://intranet.northline.example.

## First-day user checklist
1. Sign in with the corporate account, not a personal Microsoft or Apple ID.
2. Set a laptop PIN or password and confirm the screen locks after five minutes.
3. Open Outlook and send a test message to the manager.
4. Join a Teams test call and check the headset.
5. Connect to VPN and open one internal site.
6. Print a test page to the floor printer.
7. Show the user how to open a service-desk ticket.

## Find the correct printer
Office printers are named by site and floor, for example SEA-3-HP-Color or AUS-1-Canon-BW. The floor map is on the intranet printer page. Do not install a home printer on a managed laptop unless Endpoint Engineering approved it.

## Install a printer on Windows
1. Confirm the laptop is on Northline-Corp or Ethernet. Printers are not published on guest Wi-Fi.
2. Open Settings > Bluetooth & devices > Printers & scanners > Add device.
3. If the floor printer appears, select it and wait for the driver to install.
4. If it does not appear, choose "Add manually", select "Add a printer using an IP address", and enter the address from the intranet printer page.
5. Choose the vendor driver offered by the print server. Do not download a driver from a random website.
6. Print a Windows test page.
7. Set the floor printer as default only if the user asks.

## Install a printer on macOS
1. Confirm the Mac is on Northline-Corp or Ethernet.
2. Open System Settings > Printers & Scanners > Add Printer, Scanner, or Fax.
3. Select the floor printer if it appears in the Default list.
4. If it does not appear, choose IP, enter the printer address, set Protocol to HP Jetdirect or IPP as listed on the intranet page, and use the matching driver.
5. Print a test page from Preview or TextEdit.
6. If macOS asks to install software from the print server, allow it.

## Printer will not print
1. Check that the printer has paper, toner, and no error light.
2. Confirm the laptop is on the corporate network, not Northline-Guest.
3. Open the print queue and cancel stuck jobs.
4. Remove the printer and add it again.
5. Print a test page from another laptop on the same floor. If that also fails, the printer or print server is the fault; escalate to Endpoint Engineering with the printer name.
6. If only one laptop fails, reinstall the driver and reboot.

## Badge release printing
Color printers use badge release. The job waits until the user taps a badge at the printer.
1. Send the job to the follow-me queue named SEA-FollowMe or AUS-FollowMe.
2. At the printer, tap the badge and release the job.
3. If the badge is not recognized, the badge may not be linked to the user account. Escalate to Identity with the badge number.

## Dock, monitors, and headset
1. Connect the USB-C dock to power first, then to the laptop.
2. If a monitor stays black, reseat the cable and try the laptop HDMI or USB-C port directly.
3. Set the headset as the default input and output in Teams before the first call.
4. On macOS, allow microphone access for Teams when prompted.

## Escalate when
Escalate to Endpoint Engineering when management enrollment fails, FileVault or BitLocker will not enable, a whole floor cannot print, or a required app will not install after one reboot. Escalate to Identity when the user account or badge mapping is missing.
`,
};
