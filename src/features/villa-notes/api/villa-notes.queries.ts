import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, unwrap } from "@/shared/api/client"
import type { ApiSuccess } from "@/shared/api/types"
import {
  buildWriteHeaders,
  executeWrite,
  type WriteRequest,
} from "@/shared/api/write-safety"
import type {
  CreateVillaNoteArgs,
  DeleteVillaNoteArgs,
  UpdateVillaNoteArgs,
  VillaNote,
} from "./villa-notes.types"

export const villaNotesKeys = {
  all: ["villa-notes"] as const,
  villa: (villaId: string) => [...villaNotesKeys.all, villaId] as const,
}

export async function listVillaNotes(villaId: string): Promise<VillaNote[]> {
  return unwrap(api.get<ApiSuccess<VillaNote[]>>(`/villas/${villaId}/notes`))
}

export function createVillaNote(
  villaId: string,
  text: string,
  write: WriteRequest,
): Promise<VillaNote> {
  return executeWrite(write, () =>
    unwrap(
      api.post<ApiSuccess<VillaNote>>(`/villas/${villaId}/notes`, { text }, {
        headers: buildWriteHeaders(write),
      }),
    ),
  )
}

export async function updateVillaNote(
  id: string,
  text: string,
): Promise<VillaNote> {
  return unwrap(
    api.patch<ApiSuccess<VillaNote>>(`/villa-notes/${id}`, { text }),
  )
}

export async function deleteVillaNote(id: string): Promise<void> {
  await api.delete(`/villa-notes/${id}`)
}

/** The villa's important notes, the newest first. */
export function useVillaNotesQuery(villaId: string) {
  return useQuery({
    queryKey: villaNotesKeys.villa(villaId),
    queryFn: () => listVillaNotes(villaId),
    retry: 1,
  })
}

export function useCreateVillaNoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ villaId, text, write }: CreateVillaNoteArgs) =>
      createVillaNote(villaId, text, write),
    onSuccess: (note, { villaId }) => {
      qc.setQueryData<VillaNote[]>(villaNotesKeys.villa(villaId), (list) => [
        note,
        ...(list ?? []),
      ])
    },
  })
}

export function useUpdateVillaNoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, text }: UpdateVillaNoteArgs) =>
      updateVillaNote(id, text),
    onSuccess: (note, { villaId }) => {
      qc.setQueryData<VillaNote[]>(villaNotesKeys.villa(villaId), (list) =>
        list?.map((item) => (item.id === note.id ? note : item)),
      )
    },
  })
}

export function useDeleteVillaNoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: DeleteVillaNoteArgs) => deleteVillaNote(id),
    onSuccess: (_data, { id, villaId }) => {
      qc.setQueryData<VillaNote[]>(villaNotesKeys.villa(villaId), (list) =>
        list?.filter((item) => item.id !== id),
      )
    },
  })
}
