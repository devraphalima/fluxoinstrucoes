"use client";
import { useMemo, useState } from "react";

type MemoryCell = { address:number; value:number; kind:"instruction"|"data" };
type Cpu = { ci:number; rem:number|null; rdm:number|null; ri:number|null; acc:number; opcode:string; operand:number|null; control:string; busAddress:string; busData:string; busControl:string; alu:string };
type Step = { title:string; description:string; action:(cpu:Cpu)=>Cpu; phase:string };
const initialMemory:MemoryCell[]=[
 {address:4,value:0x3b5,kind:"instruction"},{address:5,value:0x10a,kind:"instruction"},
 {address:6,value:0x30b,kind:"instruction"},{address:7,value:0x40b,kind:"instruction"},
 {address:8,value:1,kind:"data"},{address:9,value:1,kind:"data"},{address:10,value:1,kind:"data"},{address:11,value:1,kind:"data"}
];
const decode=(word:number)=>({opcode:(word>>8)&15,operand:word&255});
const names:Record<number,string>={1:"LDA",2:"STR",3:"ADD",4:"SUB"};
const binary=(n:number,bits:number)=>n.toString(2).padStart(bits,"0");
const initialCpu:Cpu={ci:5,rem:null,rdm:0x102,ri:0x201,acc:0b000001100000,opcode:"Aguardando busca",operand:null,control:"Aguardando",busAddress:"—",busData:"—",busControl:"—",alu:"—"};

function makeSteps(memory:MemoryCell[]):Step[]{
 const steps:Step[]=[];
 const push=(title:string,description:string,phase:string,action:(c:Cpu)=>Cpu)=>steps.push({title,description,phase,action});
 const read=(address:number,label:string)=>{
  push("1.1 / Endereço no REM",`A UC copia o CI para o REM (${address.toString(16).toUpperCase().padStart(2,"0")}₁₆).`,"Busca",c=>({...c,rem:address,busAddress:address.toString(16).toUpperCase().padStart(2,"0"),control:"UC → REM",busControl:"Endereço disponível"}));
  push("1.2 / Comando de leitura",`A UC solicita leitura da memória para buscar ${label}.`,"Busca",c=>({...c,control:"Leitura da memória",busControl:"MEMORY READ"}));
  push("1.3 / Memória localiza a célula",`A memória consulta o endereço ${address.toString(16).toUpperCase().padStart(2,"0")}₁₆ presente no REM.`,"Busca",c=>({...c,control:"Memória acessando endereço",busAddress:address.toString(16).toUpperCase().padStart(2,"0")}));
  const value=memory.find(m=>m.address===address)?.value??0;
  push("1.4 / Dado no RDM",`A memória transfere o conteúdo da célula para o RDM: ${binary(value,12)}.`,"Busca",c=>({...c,rdm:value,busData:binary(value,12),control:"Memória → RDM"}));
  push("1.5 / Leitura concluída", "A memória sinaliza à UC que a leitura terminou.","Busca",c=>({...c,control:"Leitura concluída",busControl:"READ COMPLETE"}));
  return value;
 };
 const instructionAddresses=[5,6,7];
 instructionAddresses.forEach((address)=>{
  const word=memory.find(m=>m.address===address)?.value??0;
  const {opcode,operand}=decode(word);
  const mnemonic=names[opcode]??"INVÁLIDA";
  const operandValue=memory.find(m=>m.address===operand)?.value??0;
  const fetched=read(address,"instrução");
  push("1.6 / RDM → RI",`A UC transfere a instrução de 12 bits do RDM para o RI.`,"Busca",c=>({...c,ri:fetched,control:"RDM → RI"}));
  push("2.1 / Incrementa CI",`A UC incrementa o CI em uma célula: ${address} + 1 = ${address+1}.`,"Incremento",c=>({...c,ci:address+1,control:"CI ← CI + 1"}));
  push("3.1–3.3 / Decodificação",`O decodificador identifica opcode ${binary(opcode,4)} como ${mnemonic}. O operando indica o endereço ${operand.toString(16).toUpperCase().padStart(2,"0")}₁₆.`,"Decodificação",c=>({...c,opcode:mnemonic,operand,control:"Decodificador → UC",busControl:"Sinais de controle"}));
  if(opcode===1||opcode===3||opcode===4){
   read(operand,"operando");
   if(opcode===1) push("5.1 / Execução LDA",`A UC transfere o operando lido para o ACC: ACC ← ${operandValue}.`,"Execução",c=>({...c,acc:operandValue,alu:"Não utilizada (transferência)",control:"RDM → ACC"}));
   if(opcode===3) push("5.1 / Execução ADD",`A ULA soma ACC (${"valor atual"}) com o operando (${operandValue}).`,"Execução",c=>({...c,acc:c.acc+operandValue,alu:`ACC + ${operandValue} = ${c.acc+operandValue}`,control:"ULA: adição"}));
   if(opcode===4) push("5.1 / Execução SUB",`A ULA subtrai o operando (${operandValue}) do ACC.`,"Execução",c=>({...c,acc:c.acc-operandValue,alu:`ACC - ${operandValue} = ${c.acc-operandValue}`,control:"ULA: subtração"}));
  }else if(opcode===2){
   push("4.1 / Endereço de destino no REM",`A UC coloca o endereço ${operand} no REM para gravar o ACC.`,"Busca do operando",c=>({...c,rem:operand,busAddress:operand.toString(16).toUpperCase(),control:"UC → REM"}));
   push("4.2 / Comando de escrita", "A UC envia o sinal de escrita à memória.","Busca do operando",c=>({...c,control:"Escrita na memória",busControl:"MEMORY WRITE"}));
   push("4.3–4.5 / Grava ACC", "O conteúdo do ACC é transferido para a célula indicada pelo operando.","Execução",c=>({...c,control:"ACC → Memória",busData:binary(c.acc,12)}));
  }else push("5.1 / Opcode não reconhecido","A instrução não corresponde às operações LDA, STR, ADD ou SUB deste modelo.","Execução",c=>({...c,control:"Instrução inválida"}));
 });
 return steps;
}

export default function Home(){
 const [step,setStep]=useState(0);
 const [cpu,setCpu]=useState<Cpu>(initialCpu);
 const [memory,setMemory]=useState(initialMemory);
 const [showGuide,setShowGuide]=useState(false);
 const steps=useMemo(()=>makeSteps(initialMemory),[]);
 const done=step>=steps.length;
 const current=steps[Math.min(step,steps.length-1)];
 function advance(){
  if(done||!current)return;
  setCpu(current.action(cpu));
  if(current.title.startsWith("4.3–4.5")) setMemory(old=>old.map(m=>m.address===cpu.rem?{...m,value:cpu.acc,kind:"data"}:m));
  setStep(s=>s+1);
 }
 function reset(){setStep(0);setCpu(initialCpu);setMemory(initialMemory);}
 const activeAddress=cpu.ci;
 return <main className="shell">
  <header><a className="logo">CPU<span>LAB</span></a><span className="topnote">ARQUITETURA DE COMPUTADORES / MATERIAL 09</span><button className="secondary" onClick={()=>setShowGuide(v=>!v)}>Guia do ciclo</button></header>
  <section className="hero"><small>SIMULADOR DIDÁTICO · MODELO DO MATERIAL 09</small><h1>O caminho de uma <em>instrução</em></h1><p>Explore as micro-operações do ciclo de instrução, acompanhando registradores, memória e barramentos.</p></section>
  {showGuide&&<aside><b>Como acompanhar</b><p>Use “Próxima micro-operação” para avançar uma ação por vez. O exemplo usa células de 12 bits, endereços de 8 bits, instruções com opcode de 4 bits e operando de 8 bits, além de endereçamento direto.</p></aside>}
  <section><div className="sectionTitle"><div><small>01 / MEMÓRIA PRINCIPAL</small><h2>Programa e dados carregados</h2></div><label>ENDEREÇOS HEXADECIMAIS · CÉLULAS DE 12 BITS</label></div>
   <div className="memoryGrid">{memory.map(cell=><div className={"memoryCell "+(cpu.rem===cell.address?"selected":"")} key={cell.address}><small>{cell.address.toString(16).toUpperCase().padStart(2,"0")}₁₆</small><code>{binary(cell.value,12).replace(/(.{4})/g,"$1 ").trim()}</code><span>{cell.kind==="instruction"?(names[decode(cell.value).opcode]??"OPCODE"):"DADO"}</span></div>)}</div>
  </section>
  <section><div className="sectionTitle"><div><small>02 / VISÃO INTERNA</small><h2>CPU e caminho dos dados</h2></div><label>UNIDADE CENTRAL DE PROCESSAMENTO</label></div>
   <div className="architecture">
    <div className="panel memoryPanel"><h3>MEMÓRIA PRINCIPAL <b>MP</b></h3><p>Endereços e células</p><div className="memoryFocus">REM → {cpu.rem===null?"—":cpu.rem.toString(16).toUpperCase().padStart(2,"0")+"₁₆"}</div><small>Dados transferidos pelo barramento de dados.</small></div>
    <div className="bus"><span>CONTROLE</span><b>↔</b><span>ENDEREÇOS</span><b>↔</b><span>DADOS</span><b>↔</b></div>
    <div className="cpu"><h3>CPU <b>EM EXECUÇÃO</b></h3><div className="panel control"><h3>UNIDADE DE CONTROLE <b>UC</b></h3><p>{cpu.control}</p><small>Barramento de controle: {cpu.busControl}</small></div>
     <div className="registers">{[["CI · CONTADOR DE INSTRUÇÕES",cpu.ci.toString(16).toUpperCase().padStart(2,"0")+"₁₆"],["REM · ENDEREÇO DE MEMÓRIA",cpu.rem===null?"—":cpu.rem.toString(16).toUpperCase().padStart(2,"0")+"₁₆"],["RI · INSTRUÇÃO",cpu.ri===null?"—":binary(cpu.ri,12)],["RDM · DADO DA MEMÓRIA",cpu.rdm===null?"—":binary(cpu.rdm,12)]].map(([label,value])=><div className="panel" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
     <div className="bottom"><div className="panel"><h3>ULA <b>ARITMÉTICA / LÓGICA</b></h3><strong>{cpu.alu}</strong><p>Opcode decodificado: <b>{cpu.opcode}</b></p></div><div className="panel"><h3>REGISTRADOR ACC</h3><strong>{binary(cpu.acc,12)}</strong><p>Valor decimal: <b>{cpu.acc}</b></p></div></div>
    </div>
   </div>
   <div className="busReadout"><div><small>BARRAMENTO DE ENDEREÇOS</small><b>{cpu.busAddress}</b></div><div><small>BARRAMENTO DE DADOS</small><b>{cpu.busData}</b></div><div><small>BARRAMENTO DE CONTROLE</small><b>{cpu.busControl}</b></div></div>
  </section>
  <section><div className="sectionTitle"><div><small>03 / CICLO PASSO A PASSO</small><h2>Micro-operações da CPU</h2></div><label>ETAPA {step} / {steps.length}</label></div>
   <div className="sim"><small>{done?"SIMULAÇÃO CONCLUÍDA":current?.phase.toUpperCase()}</small><h2>{done?"Fim da sequência":current?.title}</h2><p>{done?"O exemplo executou LDA, ADD e SUB seguindo a sequência do Material 09.":current?.description}</p><div className="progress"><span style={{width:(step/steps.length*100)+"%"}}/></div>
    <div className="phaseTags">{["Busca","Incremento","Decodificação","Busca do operando","Execução"].map((x,i)=><span className={current?.phase===x?"active":""} key={x}>{x}</span>)}</div>
    <div className="explanation"><b>↳</b><div><strong>{done?"Resultado final": "O que acontece nesta etapa"}</strong><p>{done?`ACC = ${cpu.acc} (${binary(cpu.acc,12)}₂). CI aponta para a próxima célula após as instruções executadas.`:current?.description}</p></div></div>
    <div className="actions"><button className="secondary" onClick={reset}>↺ Reiniciar</button><button className="primary" onClick={advance} disabled={done}>{done?"Concluído":"Próxima micro-operação →"}</button></div>
   </div>
  </section>
  <section><div className="sectionTitle"><div><small>04 / CONJUNTO DE INSTRUÇÕES</small><h2>Formato e operações disponíveis</h2></div><label>1 OPERANDO · ENDEREÇAMENTO DIRETO</label></div>
   <div className="instructionTable"><div><b>OPCODE</b><b>MNEMÔNICO</b><b>OPERAÇÃO</b></div><div><code>0001</code><b>LDA</b><span>ACC ← (OPE)</span></div><div><code>0010</code><b>STR</b><span>(OPE) ← ACC</span></div><div><code>0011</code><b>ADD</b><span>ACC ← ACC + (OPE)</span></div><div><code>0100</code><b>SUB</b><span>ACC ← ACC − (OPE)</span></div></div>
  </section>
  <footer>CPU<span>LAB</span><small>MODELO DIDÁTICO BASEADO NO MATERIAL 09 · CPU E REGISTRADORES</small></footer>
 </main>;
}
