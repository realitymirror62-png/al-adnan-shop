# AL ADNAN SHOP

**YOUR DIGITAL WORLD, ONE PLACE.**

## Customer platform preview

This branch preserves the approved multicolour visual design and adds:
- Supabase email/password sign-up and sign-in.
- Email confirmation flow (Supabase email confirmation is enabled).
- Password reset email and password update flow.
- Customer session display and sign-out.
- Responsive account modal styled to match the site.

The browser uses the project's Supabase publishable key only. Never place a Supabase secret/service-role key in frontend files.

## Not yet implemented
Order submission, order tracking, customer order history, admin dashboard, role-based admin access, file uploads, invoices and payment integrations are not active. These must be implemented and tested separately with server-side authorization where required.

## Deployment and testing
This is a feature branch preview. Do not change the production branch or replace the current published site until the owner reviews and approves it. Before testing email links, configure the deployed preview URL in Supabase Authentication URL Configuration (Site URL / Redirect URLs) and test sign-up, email confirmation, sign-in, password reset and sign-out end to end.

## Brand assets
The original supplied logos are used from:
- `assets/file_00000000390c9211a1e5abf4e6ad8a84.png` (horizontal logo)
- `assets/file_0000000047e491f5999758847545e75a.png` (circular logo)
