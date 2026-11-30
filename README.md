# CPU Lab — Ciclo de Instrução

Simulador interativo desenvolvido com Next.js, React e TypeScript para demonstrar o ciclo de instrução descrito no **Material 09 – CPU e Registradores**.

## Modelo didático implementado

A simulação segue a sequência apresentada no material:

1. **Busca da instrução:** CI → REM; sinal MEMORY READ; memória → RDM; leitura concluída; RDM → RI.
2. **Incremento do CI:** CI ← CI + 1 (cada instrução ocupa uma célula).
3. **Decodificação:** o decodificador interpreta o opcode e envia os sinais à UC.
4. **Busca do operando:** endereçamento direto, com leitura do endereço indicado pelo campo operando para o RDM.
5. **Execução:** LDA transfere o operando ao ACC; ADD e SUB utilizam a ULA; STR grava o ACC no endereço indicado.

## Arquitetura e dados do exemplo

- Endereços: 8 bits.
- Células de memória: 12 bits.
- Instruções: opcode de 4 bits + operando de 8 bits.
- ACC: 12 bits.
- CI e REM: 8 bits.
- Endereçamento direto.
- Instruções: LDA (0001), STR (0010), ADD (0011), SUB (0100).

A simulação inicia com CI = 05₁₀, RI = 0010 00000001₂, ACC = 000001100000₂ e RDM = 0001 00000010₂, conforme os valores apresentados no exemplo do Material 09. A sequência de instruções demonstrada nas células 05, 06 e 07 executa LDA 10, ADD 11 e SUB 11.

## Executar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Deploy

O projeto está preparado para importação na Vercel. Framework: Next.js; comando de build padrão: `next build`.

## Referência didática

Material 09 — Arquitetura de Computadores, seção 2 (Ciclo de Instrução), especialmente páginas 8–15. O simulador é uma representação didática e simplificada das micro-operações descritas nesse material.
