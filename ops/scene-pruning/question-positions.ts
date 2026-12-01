import {SCENE_IDS} from './src/learning/scene/actions'
import {SCENE_QUESTIONS} from './src/learning/scene/questions'
await Bun.write('../question-positions.json',JSON.stringify(SCENE_IDS.map(id=>({id,...Object.fromEntries(['prediction','explain'].map(part=>{const q=SCENE_QUESTIONS[id][part as 'prediction'|'explain'];return[part,{first:q.choices[0]?.id===q.correctChoiceId,correct:q.correctChoiceId,choices:q.choices.map(c=>c.id)}]}))})),null,2))
