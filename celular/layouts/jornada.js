'use strict';
window.fsjTextoJornada=function textoJornada(jornada){
 const hora=valor=>{
  const m=/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(valor);
  return m?Number(m[1])+'h'+(m[2]==='00'?'':m[2]):'';
 };
 const {inicio,almoco,retorno,fim}=jornada||{};
 if(!hora(inicio)||!hora(fim))return '';
 if(!almoco&&!retorno)return 'das '+hora(inicio)+' às '+hora(fim);
 if(!hora(almoco)||!hora(retorno))return '';
 return 'das '+hora(inicio)+' às '+hora(almoco)+' e das '+hora(retorno)+' às '+hora(fim);
};
