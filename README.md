# Rukavichka — boxing club CRM

A system for managing the internal processes of the "Rukavichka" boxing club: students and groups, payments, attendance, staff and salaries, inventory.

The front end is built with **Angular 22** (module-based approach: `NgModule`, `standalone: false`). Data comes from a NestJS API (separate repository, `rukavichka-api`).

**Live demo:** https://rukavichka.onrender.com (sign in with any of the [test accounts](#test-accounts)). The API runs on a free plan and sleeps when idle, so the first request can take about a minute.

## Getting started

Start the API first (`pnpm start:dev` in `rukavichka-api`, port 5000); its `CORS_ORIGINS` must include `http://localhost:4200`.

```bash
npm install
npm start          # http://localhost:4200
npm run build      # production build in dist/
```

### Test accounts

| Role | Login | Password |
|---|---|---|
| Super administrator | `admin` | `admin123` |
| Director | `director` | `director123` |
| Trainer (juniors, senior group) | `trainer1` | `trainer123` |
| Trainer (teenagers, senior group) | `trainer2` | `trainer123` |
| Accountant | `buh` | `buh123` |
| Student | `student` | `student123` |

The accounts are created by the API seed (`pnpm seed`).

> **Quick login.** This is a demo project, so the login page has a list of test accounts: clicking a row fills the login and password into the form. The list is controlled by `show_demo_accounts` in `src/globals/`.

## Roles and features

**Super administrator, director** — everything below, plus:
- user registration (sign-in is by login and password only, there is no self-registration; only a super administrator can create another super administrator);
- groups: juniors, teenagers, senior group, staff (schedule, trainers, monthly fee);
- **inventory**: category cards with quantity and condition; inside a category, a table of items (name, number, manufacturer, condition). Conditions: new / satisfactory / needs maintenance / needs replacement (green / yellow / orange / red).
- **holidays**: a yearly list, adding and removing; they affect the calendars and the number of working days.

**Accountant**
- *Student payments*: rows are students, columns are months, with a year switcher. Each cell shows `paid/due` (for example, `0/600`). Only months that have already begun are highlighted (taking the year into account: 12/2025 < 01/2026): 0 — red, partial — yellow, full — green. Clicking a cell opens a modal for entering the amount. Clicking a student shows their details, group and an "attended / did not attend" calendar, with holidays in light blue.
- *Staff and salaries*: a table by month, `actual / expected`. Employee card: details, position, employment start date, schedule (only unpaid leave, sick leave and vacation), monthly salary.
  - Unpaid leave is deducted from the actual salary (in proportion to the working days of the month).
  - Sick leave and vacation have a yearly limit and a remaining balance. When another year of employment ends and the balances have not been renewed, a large warning appears: "Renew sick leave and vacation".
  - Salaries for past months are fixed. The current and following months use the "Salary" field: a raise in February applies from February onwards, while earlier months keep the old amount (change history — `salary_history`).

**Trainer**
- a list of students in their own groups;
- student card: details, group, trainer's notes (flaws, weak points, health considerations, what to work on);
- monthly attendance calendar: a modal with "present / absent / absent without a reason" + a note (for example, a long-awaited achievement). Colors: green / gray / red. An absence without a reason brings up the parents' phone number.

**Student** — personal account: their own details, attendance, payments for the year.

## Structure

```
src/
  globals/                     settings (api_url, show_demo_accounts)
  variables.scss, styles.scss  variables and shared styles
  app/
    app.module.ts, app-routing.module.ts
    guards/                    AuthGuard, PermissionsGuard (role-based access)
    interceptors/              AuthInterceptor (Bearer token, API errors)
    models/                    interfaces of entities and API responses
    services/
      auth/ groups/ payments/ attendance/ staff/ inventory/ helper/ main/
    pipes/                     rolename, condition, absence, money
    components/global/         table, attendance calendar, staff schedule, student card
    layouts/                   pages (main-page/*, edit-page/*, auth-page)
```

## Working with the API

Components work only through services, and services return an `Observable` in the format `{success, message, data}`. The API address is `api_url` in `src/globals/`.

- Expected refusals arrive with HTTP 200 and `success: false`; components handle them.
- HTTP errors are handled by `AuthInterceptor`: it shows a message, hides the preloader, and on 401 logs out to `/login`.

> In Angular 22 components are `OnPush` by default, so every component explicitly sets `ChangeDetectionStrategy.Eager` to allow the familiar approach with mutable fields.
