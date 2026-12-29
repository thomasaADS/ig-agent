/* The line under a replay. boom: we took somebody out, ouch: we blew up. */
export const JOKES={
en:{boom:["Boom! Hahaha!","Return to sender!","Call your insurance!","Well done? Extra crispy!","That will buff right out!","Taxi for one!"],ouch:["That was a rental!","My poor car!","I meant to do that!","Mum is going to kill me!"]},
he:{boom:["בום! חחח!","יאפס! יצא שווארמה!","מישהו הזמין על האש?","תתקשרו לביטוח!","חחח זה יורד בפוליש!","מונית, בבקשה!","ביי ביי, נשיקות!"],ouch:["אמא׳לה, האוטו!","זה היה רכב שכור!","אבא יהרוג אותי!","התכוונתי לזה, נשבע!","יאפס! זה כאב!"]},
ar:{boom:["بووم! هههه!","اتصل بالتأمين!","من طلب مشاوي؟","تاكسي لو سمحت!","بسيطة، تلميع ويرجع!"],ouch:["السيارة مستأجرة!","يا ويلي، سيارتي!","كنت أقصد ذلك!","أبي سيقتلني!"]},
ru:{boom:["Бум! Ха-ха!","Звони в страховую!","Кто заказывал шашлык?","Такси, пожалуйста!","Это заполируется!"],ouch:["Машина же прокатная!","Моя ласточка!","Так и было задумано!","Мама меня убьёт!"]},
es:{boom:["¡Bum! ¡Jajaja!","¡Llama al seguro!","¿Quién pidió barbacoa?","¡Taxi, por favor!","¡Eso sale con cera!"],ouch:["¡Era de alquiler!","¡Mi pobre coche!","¡Lo hice a propósito!","¡Mi madre me mata!"]},
fr:{boom:["Boum ! Hahaha !","Appelle l'assurance !","Qui a commandé un barbecue ?","Taxi, s'il vous plaît !","Un coup de polish et ça repart !"],ouch:["C'était une location !","Ma pauvre voiture !","C'était voulu !","Ma mère va me tuer !"]},
de:{boom:["Bumm! Hahaha!","Ruf die Versicherung an!","Wer hat Grillfleisch bestellt?","Taxi, bitte!","Das lässt sich rauspolieren!"],ouch:["Das war ein Mietwagen!","Mein armes Auto!","Das war Absicht!","Mama bringt mich um!"]},
pt:{boom:["Bum! Hahaha!","Liga para o seguro!","Quem pediu churrasco?","Táxi, por favor!","Isso sai com polimento!"],ouch:["Era alugado!","Meu pobre carro!","Foi de propósito!","Minha mãe vai me matar!"]}};
let bag={};
/* a line that was not heard for a while */
export function joke(lang,kind){const all=(JOKES[lang]||JOKES.en)[kind],k=lang+kind;if(!bag[k]?.length){const last=bag[k+'L'];bag[k]=all.map(l=>[l===last?2:Math.random(),l]).sort((a,b)=>b[0]-a[0]).map(a=>a[1]);if(all.length>1&&bag[k].at(-1)===last)bag[k].reverse()}return bag[k+'L']=bag[k].pop()}
