import { z } from 'zod'

export const PensaBoardImageSchema = z
  .string()
  .max(350_000)
  .regex(
    /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[A-Za-z0-9+/=]+$/,
  )
