# nimbuz-portal-fe

## latest version

1.1.7

## change log

### 1.1.7
QB UI Fix - Application Creation

### 1.1.6
QB Fix - Edit Environment variables & secrets

### 1.1.5
Git Branching version changes 

### 1.0.27

implementation:
UI automation - create environment variables, create secrets
UI Bug fix - Application Setting Section
Phone number changes in register page

### 1.0.26

implementation:
Edit Tools(Update button) - navigate the user to the Tools List page, budgets updates

### 1.0.25

implementation:
Budgets Feature Implementation
Editsettings page fixed instancetype ui fix

### 1.0.24

implementation:
Code as Config Updates
Delete Tool Public Endpoint
Private & Public Endpoint Enable/Disable

### 1.0.23

implementation:
Settings build and deploy changed disable and enable based on application status
Delete confirmation error message changed

### 1.0.22

implementation:
How to Use the Tools Page implementation
Add cancel button and navigation in edit-tool
navigate to view-tool on successful update

### 1.0.21

implementation:
tools date column implementation
create & edit application emphemeral storage removal
UI automation environment variables

### 1.0.20

implementation:
Application creation test cases
integrate real API for How to Use tab

### 1.0.19

implementation:
Environment Resource Quota Validation

### 1.0.18

implementation:
Billing Section enhancement and ui automation

### 1.0.18

implementation:
Billing Section enhancement and ui automation

### 1.0.18

implementation:
Dashboard status api implementation

### 1.0.17

implementation:
File Upload and Format Validation, UI Warning Alerts
UI Automation with Playwright Test Cases

### 1.0.16

implementation:
secret component navigation changes
ui changes

### 1.0.15

implementation:
Enviroinment level api-key for llm modals
deployemnts bugfixes
added UI-automation testcases

### 1.0.14

implementation:
Action button implementation tools and deployments

### 1.0.13

implementation:
Deployment : Type-VCS:  Allow users to change the branch
credit balance api key changes

### 1.0.12

implementation:
deployment error messages changes as per qb
navigate to release tab once save from tabs
Automation:
basic details - qb ui and testfile
deployment type - testfiles

### 1.0.11

Bug fixes:

- Tools network page fixes
- billing instant type monthly values
- pagination in billing fixes
Automation:
deployment type 2 ui Changes

### 1.0.10

implementation: tool monthly calculation, qb ui changes, application logs changes, billing filter fix and bugfixes

- Added Display Current Project and Environment in the Dashboard
- Updated Tools Metrics with reusable Datepicker changes
- Removed Usage Analytics refresh loading behavior
- instance type incident fixed

### 1.0.9

implementation: Auto load Usage Analytics Filters, Reusable Date Range Picker Component & UI/UX Bug Fix

### 1.0.8

implementation: Credit balance Api integration & ui/ux bug fixes

### 1.0.7

implementation: tool start and stop implementation & qb/fixes in deployment type vcs

### 1.0.6

implementation: show balance toaster added
bugfix: <https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3066>
        <https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3071>
        <https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3039>

### 1.0.5

implementation: playwright e2e implementation

### 1.0.4

implementation: cpu throttle graph
bugfix: <https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3057>

### 1.0.3

incident:
<https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3062>

implementation:
 delete functionality in user module and validations

bug fixes:
<https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3055> -- port issue
<https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3054> -- replica error message
<https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3058> -- code as config validation
<https://gitlab.dilligentech.com/dt/paas/nimbuz-ops-hub/-/issues/3056> -- application name validation

### 1.0.2

- loader fix for review page
Bug Fix: redeploy after cancel setting page should be editable

### 1.0.1

Bug Fix:
INC-3000  : blocking the action with a message 'Tool is deploying, please wait' similar to the deployments
Issue -2978 : Enable authentication not retaining its state
Issue - 3010 : Incorrect message for redepoly
Issue - 2999 : Project- description field validation
Issue -3009 : Incorrect message on resume after cancel pop-up
Issue- 3007 : Port field validation

### 1.0.1

- RabbitMQ Integration
- Tool Field Validation
- Applied UI feedback changes for tools
- Status Handling Enhancements
- Bug Fixes & Refactoring

## Getting started

#### <i>Prerequisites</i>

Before you begin, make sure your development environment includes `Node.js®` and an `npm` package manager.

###### Node.js

[**Angular 17**](https://angular.io/guide/what-is-angular) requires `Node.js` LTS version `^18.13` or `^20.09`.

- To check your version, run `node -v` in a terminal/console window.
- To get `Node.js`, go to [nodejs.org](https://nodejs.org/).

###### Angular CLI

Install the Angular CLI globally using a terminal/console window.

```bash
npm install -g @angular/cli
```

### Installation

``` bash
npm install
npm update
```

### Basic usage

``` bash
# dev server with hot reload at http://localhost:4200
$ npm start (or)
$ ng serve 
```

Navigate to [http://localhost:4200](http://localhost:4200). The app will automatically reload if you change any of the source files.

#### Build

Run `build` to build the project. The build artifacts will be stored in the `dist/` directory.

```bash
# build for production with minification
$ npm run build
```

## What's included

Within the download you'll find the following directories and files, logically grouping common assets and providing both compiled and minified variations.
Its is not accurate but You'll see something like this:

```

PORTAL-FE
├── src/                         # project root
│   ├── app/                     # main app directory
|   │   ├── icons/               # icons set for the app
|   │   ├── layout/              # layout 
|   |   │   └── default-layout/  # layout components
|   |   |       └── _nav.js      # sidebar navigation config
|   │   └── views/               # application views
│   ├── assets/                  # images, icons, etc.
│   ├── components/              # components for demo only
│   ├── scss/                    # scss styles
│   └── index.html               # html template
│
├── angular.json
├── README.md
└── package.json
```

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.
