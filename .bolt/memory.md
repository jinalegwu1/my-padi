# Project memory

My PADI is a multilingual AI companion built with Nigeria in mind. Users
type their messages and PADI replies in writing.

## Visual design

Use the published PADI welcome, country selection, sign-in and text chat screens
as the visual reference. The welcome screen pairs the gold knot and Ada’s
portrait with a forest-green background and serif headings. Country selection
and sign-in use cream panels. The text chat uses a forest-green menu and a
cream conversation area in light mode. [PADI design reference](https://my-padi-frontend.vercel.app/)

The Expo components live in `frontend/src/components/entry` and
`frontend/src/components/chat`. [Project README](../README.md#padi-design)

## Accounts

Users sign in with their country dialing code, phone number and password.
The minimum password length is six characters. Registration creates a session
in one step. Phone verification and one-time codes were retired.

The sign-in screen offers **Forgot password?** for accounts with or without
an existing password. It matches the phone number and date of birth entered at
registration, then lets the user set a new password. [Account recovery](../README.md#current-status)
