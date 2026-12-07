/** SDK for trusted, bundled apps. External websites do not receive this object. */
import { useOS } from "./store";
import type { AppId, VFile } from "./types";
export const pixelSDK = {
  launch: (app: AppId, payload?: string) => useOS.getState().open(app, payload),
  notify: (title: string, body: string, action?: AppId) =>
    useOS.getState().notify(title, body, action),
  files: {
    list: (parent: string | null) =>
      useOS.getState().files.filter((f) => f.parent === parent && !f.trash),
    read: (id: string) =>
      useOS.getState().files.find((f) => f.id === id && !f.trash),
    create: (file: Pick<VFile, "name" | "parent" | "kind"> & Partial<VFile>) =>
      useOS.getState().addFile(file),
    write: (id: string, content: string) =>
      useOS.getState().updateFile(id, { content }),
    trash: (id: string) => useOS.getState().deleteFile(id),
  },
};
