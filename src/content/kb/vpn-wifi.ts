import type { SourceDocument } from "@/lib/types";

export const vpnWifiGuide: SourceDocument = {
  id: "vpn-wifi",
  title: "VPN & Wi-Fi Troubleshooting Guide",
  filename: "vpn-wifi-troubleshooting.md",
  kind: "preloaded",
  summary:
    "Diagnose corporate VPN, split-tunnel, DNS, and office or home Wi-Fi failures on Windows and macOS.",
  text: `# VPN & Wi-Fi Troubleshooting Guide

Owner: IT Service Desk
Applies to: Windows 11, macOS 14+, corporate laptops
Last reviewed: March 2026

## Purpose
Use this guide when a user cannot connect to the corporate VPN, the VPN shows Connected but internal sites fail, or Wi-Fi is unstable at home or in the office. Collect the operating system, VPN client version, network name, and the exact error before changing settings.

## Before you start
1. Confirm the laptop is on a trusted network and the clock is set automatically. Certificate and MFA checks fail when the clock is more than five minutes off.
2. Ask whether the issue happens on one network only. A home ISP, hotel captive portal, or phone hotspot often blocks VPN ports.
3. Have the user open the VPN client and read the status line: Disconnected, Connecting, Connected, or Error.
4. Note the VPN client. The standard client is GlobalProtect. Contractors may still use Cisco AnyConnect.

## VPN will not connect
1. Disconnect from any captive portal. Open a browser and load https://neverssl.com. If a hotel or airport login page appears, complete it first.
2. Switch networks if possible. Test a phone hotspot. If the VPN connects on the hotspot, the original network is blocking UDP 4501 or TCP 443.
3. Quit the VPN client completely, including the tray or menu-bar icon, then reopen it.
4. Confirm the portal address is vpn.northline.example. A typo or an old bookmark is a common cause of "portal not found".
5. Sign in with the corporate email and approve the MFA prompt. If MFA never arrives, follow the Password Reset & MFA SOP.
6. If the client reports "Gateway timeout" or "Could not connect to the gateway", reboot the laptop and retry once.
7. If it still fails, collect the client logs from Settings > Troubleshooting > Export logs and escalate to Network Operations.

## VPN connects but internal sites fail
This is usually split tunneling, DNS, or a missing route, not a password problem.
1. Confirm the VPN status reads Connected and write down the assigned VPN IP address.
2. Disconnect, wait ten seconds, and reconnect to the same gateway.
3. Try an internal name, then an internal IP. If the IP works and the name fails, the issue is DNS.
4. On Windows, run \`ipconfig /flushdns\`. On macOS, run \`sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder\`.
5. Open the VPN client and confirm the connection mode is "Always On" for managed laptops. Do not disable split tunneling unless Network Operations asks you to.
6. Browse to https://intranet.northline.example. If that page loads, the tunnel is healthy and the original site may be down.
7. If internal names still fail, check that the Wi-Fi or Ethernet adapter is not using a manual DNS server such as 8.8.8.8. Corporate DNS must come from the VPN.
8. Escalate with the VPN IP, the failing hostname, and whether the IP address of that host responds to ping.

## VPN drops during calls or file copies
1. Prefer Ethernet or a 5 GHz Wi-Fi network. Congested 2.4 GHz Wi-Fi drops the tunnel.
2. Pause large cloud backups while on VPN.
3. Disable third-party "VPN booster" or privacy VPN apps. Only the corporate client may run.
4. If drops happen every few minutes on every network, reinstall the VPN client from the Company Portal and reboot.

## Office Wi-Fi will not connect
The corporate SSIDs are Northline-Corp for managed laptops and Northline-Guest for visitors.
1. Forget the network, then reconnect. On Windows use Settings > Network & internet > Wi-Fi > Manage known networks. On macOS use System Settings > Wi-Fi > Details > Forget This Network.
2. Managed laptops must join Northline-Corp with the device certificate. A password prompt on Northline-Corp means the certificate is missing; do not type the guest password there.
3. If the laptop sees no corporate SSIDs, toggle Wi-Fi off and on, then move closer to an access point.
4. Confirm airplane mode is off and the Wi-Fi radio is enabled.
5. Guest users join Northline-Guest and accept the acceptable-use page. Guest Wi-Fi cannot reach internal file shares.

## Home Wi-Fi keeps dropping
1. Restart the home router and the laptop.
2. Forget the home SSID and reconnect with the current Wi-Fi password.
3. Prefer 5 GHz if the laptop is in the same room as the router. Use 2.4 GHz only when walls weaken the signal.
4. Pause OS updates and cloud photo sync long enough to test a video call.
5. If only the corporate VPN drops while ordinary websites stay up, follow "VPN drops during calls or file copies".
6. If every device in the home drops, the ISP or router is the cause. The service desk cannot repair a home router, but we can confirm the laptop radio is healthy.

## macOS Wi-Fi or VPN permission prompts
1. If macOS asks to allow the VPN configuration, the user must approve it with an administrator password or Touch ID.
2. If the prompt was denied, open System Settings > Privacy & Security and allow the VPN client under Local Network and, if listed, Network Extensions.
3. After a macOS upgrade, reopen GlobalProtect once so it can reinstall the system extension.

## Windows Wi-Fi adapter reset
1. Open Settings > Network & internet > Advanced network settings > Network reset only if ordinary reconnects failed.
2. A network reset removes saved Wi-Fi networks. Warn the user first.
3. After the reset, reboot, join Wi-Fi again, and reconnect the VPN.

## What to collect before escalating
- Operating system and version
- VPN client name and version
- SSID or "Ethernet"
- Exact error text or a screenshot
- Whether a phone hotspot works
- VPN client logs if the client can export them

## Escalate when
Escalate to Network Operations when two networks fail, the gateway is unreachable for multiple users, or an office SSID is missing for everyone on a floor. Escalate to Identity if MFA or the device certificate is the blocker.
`,
};
