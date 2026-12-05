import { Routes } from '@angular/router';

// myrmidon
import { jwtAdminGuard, jwtGuard } from '@myrmidon/auth-jwt-login';

import { pendingChangesGuard } from '@myrmidon/cadmus-core';
import { editorGuard } from '@myrmidon/cadmus-api';

// locals
import { HomeComponent } from './home/home.component';
import { ManageUsersPageComponent } from './manage-users-page/manage-users-page.component';
import { RegisterUserPageComponent } from './register-user-page/register-user-page.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { LoginPageComponent } from './login-page/login-page.component';
import { EditFrameStatsPageComponent } from './edit-frame-stats-page/edit-frame-stats-page.component';
import { GraphDemoPageComponent } from './graph-demo-page/graph-demo-page.component';
import { ThesEntriesPickerDemoPageComponent } from './thes-entries-picker-demo-page/thes-entries-picker-demo-page.component';
import { DiffDemoPageComponent } from './diff-demo-page/diff-demo-page.component';

export const routes: Routes = [
  // auth
  { path: 'login', component: LoginPageComponent },
  {
    path: 'reset-password',
    component: ResetPasswordComponent,
  },
  {
    path: 'register-user',
    component: RegisterUserPageComponent,
    canActivate: [jwtAdminGuard],
  },
  {
    path: 'manage-users',
    component: ManageUsersPageComponent,
    canActivate: [jwtAdminGuard],
  },
  {
    path: 'stats',
    component: EditFrameStatsPageComponent,
    canActivate: [jwtGuard],
  },
  // cadmus
  {
    path: 'demo/layers',
    loadComponent: () =>
      import('@myrmidon/cadmus-layer-demo').then(
        (module) => module.LayerDemoComponent,
      ),
  },
  {
    path: 'demo/picker',
    component: ThesEntriesPickerDemoPageComponent,
  },
  {
    path: 'demo/diff',
    component: DiffDemoPageComponent,
  },
  {
    path: 'demo/graph',
    component: GraphDemoPageComponent,
    canActivate: [jwtGuard],
  },
  // cadmus - items
  {
    path: 'items/:id/history',
    loadComponent: () =>
      import('@myrmidon/cadmus-ui-history').then(
        (module) => module.ItemHistoryPageComponent,
      ),
    canActivate: [jwtGuard],
  },
  {
    path: 'items/:id',
    loadComponent: () =>
      import('@myrmidon/cadmus-item-editor').then(
        (module) => module.ItemEditorComponent,
      ),
    canActivate: [jwtGuard],
    canDeactivate: [pendingChangesGuard],
  },
  {
    path: 'items',
    loadComponent: () =>
      import('@myrmidon/cadmus-item-list').then(
        (module) => module.ItemListComponent,
      ),
    canActivate: [jwtGuard],
  },
  {
    path: 'search',
    loadComponent: () =>
      import('@myrmidon/cadmus-item-search').then(
        (module) => module.ItemSearchComponent,
      ),
    canActivate: [jwtGuard],
  },
  // cadmus - thesauri
  {
    path: 'thesauri/:id',
    loadComponent: () =>
      import('@myrmidon/cadmus-thesaurus-editor').then(
        (module) => module.ThesaurusEditorFeatureComponent,
      ),
    canActivate: [editorGuard],
    canDeactivate: [pendingChangesGuard],
  },
  {
    path: 'thesauri',
    loadComponent: () =>
      import('@myrmidon/cadmus-thesaurus-list').then(
        (module) => module.ThesaurusListComponent,
      ),
    canActivate: [editorGuard],
  },
  // cadmus - parts
  {
    path: 'items/:iid/general',
    loadChildren: () =>
      // the history routes are added lazily, with their library
      Promise.all([
        import('@myrmidon/cadmus-part-general-pg'),
        import('@myrmidon/cadmus-ui-history'),
      ]).then(([module, history]) =>
        history.withHistoryRoutes(module.CADMUS_PART_GENERAL_PG_ROUTES),
      ),
    canActivate: [jwtGuard],
  },
  {
    path: 'items/:iid/philology',
    loadChildren: () =>
      // the history routes are added lazily, with their library
      Promise.all([
        import('@myrmidon/cadmus-part-philology-pg'),
        import('@myrmidon/cadmus-ui-history'),
      ]).then(([module, history]) =>
        history.withHistoryRoutes(module.CADMUS_PART_PHILOLOGY_PG_ROUTES),
      ),
    canActivate: [jwtGuard],
  },
  {
    path: 'items/:iid/taxonomy',
    loadChildren: () =>
      // the history routes are added lazily, with their library
      Promise.all([
        import('@myrmidon/cadmus-part-taxo-pg'),
        import('@myrmidon/cadmus-ui-history'),
      ]).then(([module, history]) =>
        history.withHistoryRoutes(module.CADMUS_PART_TAXO_PG_ROUTES),
      ),
    canActivate: [jwtGuard],
  },
  // cadmus - graph
  {
    path: 'graph',
    loadComponent: () =>
      import('@myrmidon/cadmus-graph-pg-ex').then(
        (module) => module.GraphEditorExFeatureComponent,
      ),
    canActivate: [jwtGuard],
  },
  // cadmus - profile view
  {
    path: 'facets/graph',
    loadComponent: () =>
      import('./facet-graph-page/facet-graph-page.component').then(
        (module) => module.FacetGraphPageComponent,
      ),
    canActivate: [jwtGuard],
  },
  // cadmus - preview
  {
    path: 'preview',
    loadChildren: () =>
      import('@myrmidon/cadmus-preview-pg').then(
        (module) => module.CADMUS_PART_PREVIEW_PG_ROUTES,
      ),
    canActivate: [jwtGuard],
  },
  // cadmus - profile import
  {
    path: 'profile/import',
    loadChildren: () =>
      import('@myrmidon/cadmus-profile-import').then(
        (module) => module.CADMUS_PROFILE_IMPORT_ROUTES,
      ),
    canActivate: [jwtAdminGuard],
  },
  // cadmus - profile editor
  {
    path: 'profile',
    loadChildren: () =>
      import('@myrmidon/cadmus-profile-editor').then(
        (module) => module.CADMUS_PROFILE_EDIT_ROUTES,
      ),
    canActivate: [jwtAdminGuard],
  },
  // cadmus - flags
  {
    path: 'flags',
    loadComponent: () =>
      import('@myrmidon/cadmus-flags-pg').then(
        (module) => module.FlagsEditorFeatureComponent,
      ),
    canActivate: [jwtAdminGuard],
  },
  // home
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  // fallback
  { path: '**', component: HomeComponent },
];
