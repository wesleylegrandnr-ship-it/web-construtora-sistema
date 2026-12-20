import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,deleteDoc,writeBatch} from 'firebase/firestore';

const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID};
export const configured=Object.values(config).every(Boolean);
const app=configured?initializeApp(config):null;
export const auth=app?getAuth(app):null;
export const db=app?getFirestore(app):null;
export type Role='owner'|'admin'|'viewer';
export const roles:Record<Role,string>={owner:'Proprietário',admin:'Administrador',viewer:'Consulta'};
export type RecordData={id:string;kind:string;[k:string]:any};
const collections={records:'webGestaoRecords',photos:'webGestaoFotos',users:'webGestaoUsuarios'};
const validKinds=['obras','etapas','responsaveis','materiais','medicoes','tarefas','ocorrencias','diario','ponto','financeiro'];
const safeId=(s:any)=>typeof s==='string' && /^[a-zA-Z0-9_-]{1,99}$/.test(s);
function validateRecord(r:any):asserts r is RecordData{
  if(!r||!safeId(r.id)||!validKinds.includes(r.kind)||JSON.stringify(r).length>40000)throw Error('Registro inválido no backup.');
}
export async function membership(email:string){const d=await getDoc(doc(db!,collections.users,email));return d.exists()?d.data().role as Role:null;}
export async function users(){const s=await getDocs(collection(db!,collections.users));return s.docs.map(d=>({email:d.id,name:String(d.data().name||''),role:d.data().role as Role}));}
export async function grant(email:string,name:string,role:'admin'|'viewer'){await setDoc(doc(db!,collections.users,email.trim().toLowerCase()),{name:name.trim(),role});}
export async function revoke(email:string){await deleteDoc(doc(db!,collections.users,email));}
export async function recordsApi(method:string,body?:any){
  if(method==='GET'){const s=await getDocs(collection(db!,collections.records));return s.docs.map(d=>({...d.data(),id:d.id})).sort((a:any,b:any)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));}
  if(method==='POST'){const list=Array.isArray(body)?body:[body];list.forEach(validateRecord);for(let i=0;i<list.length;i+=400){const batch=writeBatch(db!);for(const r of list.slice(i,i+400))batch.set(doc(db!,collections.records,r.id),{...r,updatedAt:new Date().toISOString()});await batch.commit();}return {ok:true};}
  if(method==='DELETE'){if(!safeId(body?.id))throw Error('ID inválido.');const ref=doc(db!,collections.records,body.id);const existing=await getDoc(ref);if(['obras','responsaveis'].includes(existing.data()?.kind)){const all=await recordsApi('GET') as any[];if(all.some(r=>r.obra===body.id||r.responsavel===body.id))throw Error('Existem registros vinculados. Remova ou transfira-os antes de excluir.');}await deleteDoc(ref);return {ok:true};}
  throw Error('Método inválido.');
}
function toData(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(String(reader.result));reader.readAsDataURL(blob);});}
export async function uploadPhoto(id:string,file:Blob){const data=await toData(file);if(data.length>750000||!/^data:image\/(jpeg|png|webp);base64,/.test(data))throw Error('Foto muito grande ou inválida. Use JPG, PNG ou WebP de tamanho reduzido.');await setDoc(doc(db!,collections.photos,id),{data});return 'photo:'+id;}
export async function readPhoto(ref:string){if(!ref.startsWith('photo:'))return '';const id=ref.slice(6);if(!safeId(id))return '';const d=await getDoc(doc(db!,collections.photos,id));return d.exists()?String(d.data().data):'';}
export async function makeBackup(records:RecordData[]){const photos:Record<string,string>={};for(const r of records){if(typeof r.foto==='string'&&r.foto.startsWith('photo:')){const value=await readPhoto(r.foto);if(!value)throw Error('Uma foto não foi encontrada. Verifique antes de exportar.');photos[r.foto.slice(6)]=value;}}return {schemaVersion:2,exportedAt:new Date().toISOString(),records,photos};}
export async function importBackup(data:any){
  if(!data||![1,2].includes(data.schemaVersion)||!Array.isArray(data.records))throw Error('Arquivo de backup inválido.');
  data.records.forEach(validateRecord);
  const photos=data.photos||{};
  for(const [id,value] of Object.entries(photos)){if(!safeId(id)||typeof value!=='string'||value.length>750000||!/^data:image\/(jpeg|png|webp);base64,/.test(value))throw Error('Foto inválida no backup.');}
  const missing=data.records.filter((r:RecordData)=>r.foto&&(!String(r.foto).startsWith('photo:')||!photos[String(r.foto).slice(6)]));
  if(missing.length)throw Error('O backup tem '+missing.length+' foto(s) ainda no servidor antigo. Exporte ou transfira essas fotos antes de importar, para não perder anexos.');
  const existing=await recordsApi('GET') as RecordData[];const ids=new Set(existing.map(r=>r.id));
  if(data.records.some((r:RecordData)=>ids.has(r.id)))throw Error('Existem IDs já cadastrados. A importação foi cancelada para evitar sobrescrever dados.');
  for(const [id,value] of Object.entries(photos))await setDoc(doc(db!,collections.photos,id),{data:value});
  await recordsApi('POST',data.records);
}
