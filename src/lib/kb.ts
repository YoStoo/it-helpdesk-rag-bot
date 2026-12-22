import { onboardingPrintersGuide } from "@/content/kb/onboarding-printers";
import { passwordMfaSop } from "@/content/kb/password-mfa";
import { phishingPlaybook } from "@/content/kb/phishing-incident";
import { softwareAccessSop } from "@/content/kb/software-access";
import { vpnWifiGuide } from "@/content/kb/vpn-wifi";
import type { SourceDocument } from "@/lib/types";

export const PRELOADED_DOCUMENTS: SourceDocument[] = [
  vpnWifiGuide,
  passwordMfaSop,
  onboardingPrintersGuide,
  phishingPlaybook,
  softwareAccessSop,
];

export const SAMPLE_QUESTIONS = [
  "My VPN connects but I can't reach internal sites. What should I check?",
  "How do I reset a forgotten password and re-enroll MFA?",
  "How do I set up the floor printer on a new Mac?",
  "I clicked a phishing link and entered my password. What do I do?",
  "Office Wi-Fi will not connect on a managed laptop.",
  "How do I request access to a shared drive?",
  "The account is locked after too many sign-in attempts.",
  "A user lost the phone that had Authenticator. What next?",
];

export const FOLLOW_UPS_BY_DOCUMENT: Record<string, string[]> = {
  "vpn-wifi": [
    "VPN connects but internal sites fail. Is this DNS?",
    "What should I collect before escalating a VPN issue?",
    "Home Wi-Fi keeps dropping during calls.",
  ],
  "password-mfa": [
    "How do I verify identity before a password reset?",
    "How do I issue a Temporary Access Pass?",
    "MFA prompt never arrives. What should I check?",
  ],
  "onboarding-printers": [
    "How do I install a printer on Windows?",
    "What is the first-day checklist for a new laptop?",
    "Badge release printing is not recognizing the badge.",
  ],
  "phishing-incident": [
    "The user clicked a link but did not enter a password.",
    "What should I never do during a phishing report?",
    "A laptop was stolen. What do I record?",
  ],
  "software-access": [
    "How do I install an app from Company Portal?",
    "Can a user get local administrator rights?",
    "Shared drive access was approved but still denied.",
  ],
};
