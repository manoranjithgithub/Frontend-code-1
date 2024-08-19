import { createAction, props } from '@ngrx/store';
import { ListItem } from '../modal/list-item.model';

export const loadItems = createAction('[Dropdown] Load Items');
export const loadItemsSuccess = createAction(
  '[Dropdown] Load Items Success',
  props<{ items: ListItem[] }>()
);
export const loadItemsFailure = createAction(
  '[Dropdown] Load Items Failure',
  props<{ error: any }>()
);

export const updateSelectedValue = createAction(
    '[Dropdown] Update Selected Value',
    props<{ selectedValue: ListItem | null }>()
  );
