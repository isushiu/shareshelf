# ShareShelf

Community borrowing app for UiTM students and hostel residents.
**Borrow more. Buy less. Share better.**

ENT600 Technology Entrepreneurship – group project prototype (CDCS2596C).

## What it does

- Register with a UiTM student email
- Browse and search items by category, free/paid, dates and pickup area (works on phone and laptop)
- List your own items as **Free to borrow** or **Paid (RM per day / per borrow)**
- Availability calendar with booked days, and clear terms (pickup point, longest borrow, optional deposit)
- Send a borrowing request with pick-up and return dates
- Owner approves or rejects the request
- QR code handover at collection and return, with optional condition photos
- Return-date reminders and notifications
- In-app chat between borrower and owner
- Ratings, reviews and on-time return rate on each profile
- Report a listing

## Try it

Open the live link, then log in with one of the demo accounts on the first screen.
Use two accounts (for example Nurul Aina and Danial Haziq) to try both the borrower and owner side.

To test the QR scan, open the booking on two phones: one shows the QR, the other taps **Scan**.
On a laptop without a camera, type the code shown under the QR.

## Built with

Plain HTML, CSS and JavaScript, hosted on GitHub Pages.
Data is saved in the browser (localStorage), so each phone has its own copy.
Use **Profile → Reset demo data** to start over.

The full version is planned on Flutter + Firebase (see report section 3.4.1.5).

## Item photos

Put real photos in `img/items/` named after the item id (`i1.jpg` … `i15.jpg`).
They replace the category icons automatically. Photos added in the app are saved too.

## Folder structure

```
index.html
css/style.css
js/icons.js    line icons
js/data.js     demo users, items and bookings
js/store.js    saving and reading data
js/app.js      screens and logic
img/           logo and item photos
```
