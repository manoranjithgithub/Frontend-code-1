import { createReducer, on } from '@ngrx/store';
    import { ListItem } from '../modal/list-item.model';
    import { loadItems, loadItemsSuccess, loadItemsFailure, updateSelectedValue  } from './dropdown.actions';

    export interface DropdownState {
    items: ListItem[];
    error: any;
    selectedValue: ListItem | null;
    }

    export const initialState: DropdownState = {
    items: [],
    error: null,
    selectedValue:null,

    };

    export const dropdownReducer = createReducer(
        initialState,
        on(loadItems, state => ({ ...state })),
        on(loadItemsSuccess, (state, { items }) => ({ ...state, items })),
        on(loadItemsFailure, (state, { error }) => ({ ...state, error })),
        on(updateSelectedValue, (state, { selectedValue }) => ({ ...state, selectedValue }))
      );
