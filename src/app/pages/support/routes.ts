import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'tickets',
        pathMatch: 'full',
    },
    {
        path: 'tickets',
        data: { breadcrumb: 'My Tickets' },
        loadComponent: () => import('./support-tickets/support-tickets.component').then((m) => m.SupportTicketsComponent),
    },
    {
        path: 'create-ticket',
        data: { breadcrumb: 'Create Ticket' },
        loadComponent: () => import('./create-ticket/create-ticket.component').then((m) => m.CreateTicketComponent),
    },
];
