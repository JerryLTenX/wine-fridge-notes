export type InventoryActionState = {
  message: string | null
  fieldErrors: Record<string, string>
}

export type InventoryActionHandler = (
  previousState: InventoryActionState | void,
  formData: FormData
) => Promise<InventoryActionState | void>

export const initialInventoryActionState: InventoryActionState = {
  message: null,
  fieldErrors: {},
}
