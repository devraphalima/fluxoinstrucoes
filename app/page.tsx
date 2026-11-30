"use client";
import { useState } from "react";

const program = [
  { code: "LOAD R1, 5", detail: "Carrega o valor 5 no registrador R1.", op: "load1" },
  { code: "LOAD R2, 3", detail: "Carrega o valor 3 no registrador R2.", op: "load2" },
  { code: "ADD R1, R2", detail: "A ULA soma os valores de R1 e R2.", op: "add" },
  { code: "STORE 10, R1", detail: "Grava o resultado no endereço 10 da memória.", op: "store" },
  { code: "HALT", detail: "Encerra a execução do programa.", op: "halt" }
];
const phases = ["Busca (Fetch)", "Decodificação (Decode)", "Execução (Execute)", "Escrita (Write Back)"];
type State = { pc:number; mar:string; mdr:string; ir:string; r1:number; r2:number; alu:string; result:string; memory:string };
const initial:State = {pc:0,mar:"—",mdr:"—",ir:"—",r1:0,r2:0,alu:"Aguardando operação",result:"—",memory:"Vazio"};

export default function Home() {
 const [step,setStep]=useState(0);
 const [cpu,setCpu]=useState<State>(initial);
 const [help,setHelp]=useState(false);
 const finished=step===20;
 const instruction=Math.min(Math.max(Math.ceil(step/4)-1,0),4);
 const phase=step===0?-1:(step-1)%4;
 function advance(){
  if(finished)return;
  const item=program[Math.floor(step/4)], p=step%4, next={...cpu};
  if(p===0){next.pc=Math.floor(step/4);next.mar=String(next.pc).padStart(2,"0");next.mdr=item.code;}
  if(p===1)next.ir=item.code;
  if(p===2){
   if(item.op==="add"){next.alu=cpu.r1+" + "+cpu.r2;next.result=String(cpu.r1+cpu.r2);}
   else if(item.op==="load1"||item.op==="load2"){next.alu="Transferência de dado";next.result=item.op==="load1"?"5":"3";}
   else if(item.op==="store"){next.alu="Preparando escrita na memória";next.result=String(cpu.r1);}
   else{next.alu="Programa encerrado";next.result="HALT";}
  }
  if(p===3){
   if(item.op==="load1")next.r1=5;
   if(item.op==="load2")next.r2=3;
   if(item.op==="add")next.r1=cpu.r1+cpu.r2;
   if(item.op==="store")next.memory=String(cpu.r1);
   next.pc=Math.floor(step/4)+1;
  }
  setCpu(next);setStep(step+1);
 }
 function reset(){setStep(0);setCpu(initial);}
 const explanation=phase===0?"O contador de programa aponta o endereço. A instrução é transferida da memória para o MDR.":phase===1?"A Unidade de Controle interpreta a instrução armazenada no IR.":phase===2?"A CPU executa a operação indicada. A ULA realiza a soma quando necessário.":phase===3?"O resultado é gravado no registrador ou na memória, e o PC avança.":"Avance uma etapa para iniciar o ciclo de instrução.";
 return <main className="shell">
  <header><a className="logo">CPU<span>LAB</span></a><span className="topnote">SIMULADOR INTERATIVO / ARQUITETURA DE COMPUTADORES</span><button className="secondary" onClick={()=>setHelp(!help)}>Como funciona?</button></header>
  <section className="hero"><small>LABORATÓRIO DIGITAL</small><h1>O caminho de uma <em>instrução</em></h1><p>Acompanhe como uma instrução sai da memória, é interpretada e executada pelo processador.</p></section>
  {help&&<aside><b>Como a CPU trabalha?</b><p>A Unidade de Controle coordena os componentes, os registradores guardam dados temporários e a ULA realiza operações aritméticas e lógicas.</p></aside>}
  <section><div className="sectionTitle"><div><small>01 / VISÃO GERAL</small><h2>Arquitetura do processador</h2></div><label>MODELO DIDÁTICO · VON NEUMANN</label></div>
   <div className="architecture">
    <div className="panel"><h3>MEMÓRIA PRINCIPAL <b>RAM</b></h3>{program.map((x,i)=><div className={"memoryRow "+(i===instruction&&!finished?"active":i<instruction||finished?"visited":"")} key={x.code}><span>{String(i).padStart(2,"0")}</span><code>{x.code}</code></div>)}<small>MEMÓRIA[10] = {cpu.memory}</small></div>
    <div className="bus">BARRAMENTO <div>⟷</div> DE DADOS</div>
    <div className="cpu"><h3>UNIDADE CENTRAL DE PROCESSAMENTO <b>{finished?"FINALIZADA":"ATIVA"}</b></h3><div className="panel control"><h3>UNIDADE DE CONTROLE <b>UC</b></h3><p>Interpreta instruções e coordena os componentes.</p></div>
     <div className="registers"><div className="panel"><small>PC · CONTADOR DE PROGRAMA</small><strong>{cpu.pc}</strong></div><div className="panel"><small>MAR · ENDEREÇO</small><strong>{cpu.mar}</strong></div><div className="panel wide"><small>IR · INSTRUÇÃO ATUAL</small><strong>{cpu.ir}</strong></div><div className="panel wide"><small>MDR · DADO DA MEMÓRIA</small><strong>{cpu.mdr}</strong></div></div>
     <div className="bottom"><div className="panel"><h3>ULA <b>ƒ(x)</b></h3><strong>{cpu.alu}</strong><p>RESULTADO: <b>{cpu.result}</b></p></div><div className="panel"><h3>REGISTRADORES</h3><p>R1 <b>{cpu.r1}</b></p><p>R2 <b>{cpu.r2}</b></p><p>ACC <b>{cpu.r1}</b></p></div></div>
    </div>
   </div>
  </section>
  <section><div className="sectionTitle"><div><small>02 / EXECUÇÃO EM TEMPO REAL</small><h2>Controle da simulação</h2></div><label>PASSO {step} / 20</label></div>
   <div className="sim"><small>INSTRUÇÃO ATUAL</small><h2>{finished?"Programa concluído":program[instruction].code}</h2><p>{finished?"Todas as instruções foram processadas.":program[instruction].detail}</p><div className="progress"><span style={{width:(step/20*100)+"%"}}/></div>
    <div className="phases">{phases.map((x,i)=><div className={phase===i?"current":phase>i||finished?"completed":""} key={x}><b>{phase>i||finished?"✓":"0"+(i+1)}</b>{x}</div>)}</div>
    <div className="explanation"><b>↳</b><div><strong>{finished?"Execução finalizada":phase<0?"Pronto para iniciar":phases[phase]}</strong><p>{finished?"O valor 8 foi armazenado no endereço 10 da memória.":explanation}</p></div></div>
    <div className="actions"><button className="secondary" onClick={reset}>↺ Reiniciar</button><button className="primary" onClick={advance} disabled={finished}>{finished?"Concluído":"Próxima etapa →"}</button></div>
   </div>
  </section>
  <section><div className="sectionTitle"><div><small>03 / PROGRAMA NA MEMÓRIA</small><h2>Sequência de instruções</h2></div><label>ASSEMBLY SIMPLIFICADO</label></div><div className="program">{program.map((x,i)=><div className="programRow" key={x.code}><span>{String(i).padStart(2,"0")}</span><code>{x.code}</code><span>{x.detail}</span><small>{i<instruction||finished?"Concluída":i===instruction?"Em execução":"Pendente"}</small></div>)}</div></section>
  <footer>CPU<span>LAB</span><small>UM EXPERIMENTO VISUAL SOBRE O FUNCIONAMENTO DA CPU</small></footer>
 </main>;
}
