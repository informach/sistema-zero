import { activityPage, flow, Steps } from '../flow'
import type { Props } from '../shared'
import { Requests, ReviewDrawing } from './workshop'
export default function Workshop(activity: Props) {
  const { step, go } = flow(activity)
  return activityPage(activity, 9, 'desenho', () => (
    <>
      <Steps labels={['Três pedidos', 'Ficou bom?', 'O seu pedido']} at={step} go={go} />
      {step === 0 ? (
        <Requests activity={activity} />
      ) : step === 1 ? (
        <ReviewDrawing activity={activity} next="O seu pedido" />
      ) : (
        <p>O seu pedido espera o Plano Telas Aliadas.</p>
      )}
    </>
  ))
}
