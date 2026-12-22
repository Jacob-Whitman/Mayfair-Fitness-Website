# Email Routing Guide

## Where Emails Are Sent Based on Actions

| Action | Recipient(s) | Environment Variable | Notes |
|--------|--------------|---------------------|-------|
| **Contact Form** | `CONTACT_EMAIL` | `CONTACT_EMAIL` | Single recipient |
| **Feedback Form** | `CONTACT_EMAIL` | `CONTACT_EMAIL` | Single recipient |
| **Cancellation Request** | Primary: Location Manager Email<br>CC: `CONTACT_EMAIL` | Location's `manager_email`<br>Fallback: `CONTACT_EMAIL` | If location has no manager_email, uses CONTACT_EMAIL as primary |
| **Cancellation Confirmation** | User's email (from form) | N/A | Auto-reply confirmation sent to the person who submitted |

## Email Details

### Contact Form (`/api/contact`)
- **To:** `CONTACT_EMAIL`
- **Subject:** "Contact Form: [Name]"
- **Content:** Name, email, message

### Feedback Form (`/api/feedback`)
- **To:** `CONTACT_EMAIL`
- **Subject:** "Feedback: [Category]"
- **Content:** Name, email, category, message

### Cancellation Request (`/api/cancellation`)
- **To (Primary):** Location's `manager_email` (if exists), otherwise `CONTACT_EMAIL`
- **CC:** `CONTACT_EMAIL`
- **Subject:** "Cancellation Request: [Name] - [Location Name]"
- **Content:** Full name, email, phone, location, membership ID/barcode, reason, notes
- **Confirmation:** Also sends auto-reply to user's email address

## All Emails Sent From
- **From:** `SENDER_EMAIL` (must be verified domain in Resend)

## Setup
See `PAGES_FUNCTIONS_SETUP.md` section 4 for environment variable configuration.
