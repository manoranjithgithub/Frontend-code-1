import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DropdownState } from './dropdown.reducer';

const selectDropdownState = createFeatureSelector<DropdownState>('dropdown');

export const selectItems = createSelector(
  selectDropdownState,
  (state: DropdownState) => state.items
);

export const selectSelectedValue = createSelector(
  selectDropdownState,
  (state: DropdownState) => state.selectedValue
);

export const selectError = createSelector(
  selectDropdownState,
  (state: DropdownState) => state.error
);
