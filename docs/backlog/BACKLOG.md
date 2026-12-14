# Backlog — Sistema de Agendamento Stay Beautiful

Backlog do produto construído a partir do sistema em produção (React + Supabase + Vercel). Os itens **Concluídos** estão completos e servem de referência de boa escrita; os itens **A fazer** e alguns **Em andamento** estão **propositalmente incompletos** para treino de refinamento — cada um traz a seção "🧩 Para completar no refinamento".

## Visão geral

| Épico | Concluído | Em andamento | A fazer | Pontos concluídos |
|---|---|---|---|---|
| EP1 — Agendamento online pela cliente | 7 | 0 | 2 | 27 |
| EP2 — Gestão da agenda pela profissional | 6 | 0 | 4 | 21 |
| EP3 — Catálogo de serviços e combos | 3 | 0 | 1 | 10 |
| EP4 — Disponibilidade, horários e bloqueios | 3 | 0 | 2 | 7 |
| EP5 — Comunicação e integrações (WhatsApp e Google Agenda) | 3 | 1 | 1 | 10 |
| EP6 — Pagamento online (Mercado Pago) | 1 | 1 | 1 | 5 |
| EP7 — Segurança e confiabilidade | 0 | 1 | 4 | 0 |
| EP8 — Fidelização e experiência da cliente | 0 | 0 | 3 | 0 |
| **Total (44 itens)** | **23** | **3** | **18** | **80** |

Velocidade de referência: os pontos concluídos acima representam o MVP entregue — use como base para projetar as próximas sprints.

## Mapa de dependências

```mermaid
graph LR
  T03["T03"] --> S08["S08"]
  SP1["SP1"] --> S31["S31"]
  S33["S33"] --> S34["S34"]
  SP1["SP1"] --> S37["S37"]
```
_Seta = "bloqueia". Faz parte do exercício descobrir e adicionar as dependências que ainda faltam._

## Guia rápido de refinamento

- **Formato da história:** Como _[persona]_, quero _[ação]_, para _[benefício]_.
- **INVEST:** Independente, Negociável, Valiosa, Estimável, Pequena (Small), Testável.
- **Critério de aceite (Gherkin):** Dado _[contexto]_, Quando _[ação]_, Então _[resultado]_. Sempre inclua ao menos um cenário de erro.
- **Estimativa:** story points na escala Fibonacci (1, 2, 3, 5, 8, 13). 13 ou mais = quebrar a história.
- **Definition of Ready:** história escrita, critérios de aceite, estimativa, dependências mapeadas, dúvidas com a stakeholder respondidas.
- **Definition of Done:** critérios validados, testado no celular, validado com a stakeholder, publicado em produção.
- **Priorização:** MoSCoW (Must / Should / Could / Won't) ou valor x esforço.
- **Personas:** _cliente_ (quem agenda pelo site) e _profissional_ (dona do salão, stakeholder, usa o painel admin).

---

## EP1 — Agendamento online pela cliente

**Status:** Concluído · **Objetivo:** Permitir que a cliente agende sozinha, 24h por dia, sem precisar chamar no WhatsApp. · **Métrica:** Percentual de agendamentos feitos pelo site vs. agendamento manual.

### S01 · Escolher serviço ou combo com busca e ordenação por popularidade

`Story` · **Concluído** · Prioridade: High · Pontos: 3 · Labels: cliente, mvp

#### História
Como **cliente**, quero **buscar e escolher o serviço ou combo que desejo**, para **encontrar rapidamente o que quero sem rolar a lista inteira**.

#### Critérios de aceite
1. **Dado** que existem serviços e combos ativos, **quando** acesso a página de agendamento, **então** vejo serviços e combos ordenados dos mais agendados para os menos agendados.
2. **Dado** que digitei parte do nome no campo de busca, **quando** a lista é filtrada, **então** vejo apenas os itens cujo nome contém o texto digitado.
3. **Dado** que um serviço está inativo, **quando** acesso a página, **então** ele não aparece para seleção.

#### Notas técnicas
BookingPage.tsx — commit db32fd6 (ordenação por popularidade).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S01_

### S02 · Ver datas e horários disponíveis conforme a duração do serviço

`Story` · **Concluído** · Prioridade: Highest · Pontos: 5 · Labels: cliente, mvp

#### História
Como **cliente**, quero **ver somente os horários livres que comportam a duração do serviço escolhido**, para **não marcar um horário que a profissional não consegue atender**.

#### Critérios de aceite
1. **Dado** que escolhi um serviço de 90 min, **quando** seleciono uma data, **então** vejo horários de 30 em 30 min cujo término não passa do fechamento.
2. **Dado** que já existe atendimento confirmado das 15h às 16h, **quando** escolho a mesma data, **então** nenhum horário que se sobreponha a 15h–16h é exibido.
3. **Dado** que hoje não há mais horários livres, **quando** abro o calendário, **então** a primeira data selecionável é o próximo dia útil.
4. **Dado** que o dia está bloqueado ou é dia de folga, **quando** olho o calendário, **então** a data aparece desabilitada.

#### Notas técnicas
utils.ts → getAvailableSlots / getBookingFloor.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S02_

### S03 · Informar nome e WhatsApp e confirmar o agendamento

`Story` · **Concluído** · Prioridade: Highest · Pontos: 3 · Labels: cliente, mvp

#### História
Como **cliente**, quero **informar meu nome e WhatsApp e confirmar**, para **garantir meu horário e ser contatada pela profissional**.

#### Critérios de aceite
1. **Dado** que preenchi nome completo e celular válido, **quando** clico em confirmar, **então** o agendamento é salvo com status "confirmado" e sou levada à página de confirmação.
2. **Dado** que deixei o nome ou telefone em branco, **quando** clico em confirmar, **então** o sistema não deixa avançar e indica o campo obrigatório.
3. **Dado** que digito o telefone, **quando** o campo perde o foco, **então** o número é formatado como (11) 99999-9999.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S03_

### S04 · Página de confirmação com resumo e valor total

`Story` · **Concluído** · Prioridade: High · Pontos: 2 · Labels: cliente, mvp

#### História
Como **cliente**, quero **ver um resumo com serviço, data, horário e valor**, para **ter certeza de que agendei corretamente**.

#### Critérios de aceite
1. **Dado** que acabei de agendar, **quando** a página de confirmação abre, **então** vejo serviço, data, horário, endereço e "Total Geral".
2. **Dado** que agendei um combo, **quando** a confirmação abre, **então** vejo as 4 sessões com suas datas e o valor do pacote.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S04_

### S05 · Salvar o agendamento na agenda do celular

`Story` · **Concluído** · Prioridade: Medium · Pontos: 3 · Labels: cliente

#### História
Como **cliente**, quero **salvar o horário na agenda do meu celular com um clique**, para **receber o lembrete do próprio celular e não esquecer**.

#### Critérios de aceite
1. **Dado** que estou na página de confirmação no Android, **quando** toco em "Salvar na minha agenda", **então** é aberto o Google Agenda com título, data, horário e endereço preenchidos.
2. **Dado** que estou no iPhone, **quando** toco no botão, **então** é baixado um arquivo .ics que abre no Calendário.
3. **Dado** que agendei um combo, **quando** toco no botão, **então** as 4 sessões são adicionadas.

#### Notas técnicas
clientCalendar.ts — commit 36a587a.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S05_

### S06 · Cancelar o agendamento pelo link recebido

`Story` · **Concluído** · Prioridade: High · Pontos: 3 · Labels: cliente, mvp

#### História
Como **cliente**, quero **cancelar meu horário por um link, sem precisar falar com ninguém**, para **liberar o horário para outra pessoa quando não puder ir**.

#### Critérios de aceite
1. **Dado** que tenho o link de cancelamento válido, **quando** abro o link e confirmo, **então** o status muda para "cancelado" e vejo a mensagem "Cancelado!".
2. **Dado** que o link é inválido ou já foi usado, **quando** abro o link, **então** vejo a mensagem "Ops..." e o botão para fazer novo agendamento.
3. **Dado** que o agendamento foi cancelado, **quando** outra cliente consulta a mesma data, **então** o horário volta a aparecer como disponível.

#### Notas técnicas
CancelPage.tsx — usa appointments.cancel_token.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S06_

### S07 · Agendar combo de 4 sessões com intervalo mínimo entre sessões

`Story` · **Concluído** · Prioridade: High · Pontos: 8 · Labels: cliente, combo

#### História
Como **cliente**, quero **agendar as 4 sessões do combo de uma vez**, para **garantir todo o pacote sem precisar voltar ao site a cada sessão**.

#### Critérios de aceite
1. **Dado** que escolhi um combo, **quando** defino a 1ª sessão, **então** a 2ª sessão só pode ser marcada a partir de 3 dias úteis depois da 1ª.
2. **Dado** que todas as 4 sessões foram escolhidas, **quando** confirmo, **então** são criados 4 agendamentos ligados pelo mesmo combo_group_id.
3. **Dado** que um bloqueio cai entre as sessões, **quando** calculo o intervalo, **então** o dia bloqueado não conta como dia útil.

#### Notas técnicas
COMBO_MIN_SESSION_GAP_DAYS = 3 (commit fbc5168).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S07_

### S08 · Reagendar o próprio horário pelo link (sem cancelar e marcar de novo)

`Story` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: cliente, nova-funcionalidade

#### História
Como **cliente**, quero **trocar a data ou o horário pelo mesmo link de cancelamento**, para **___**.

#### Critérios de aceite
1. **Dado** que tenho um agendamento confirmado, **quando** abro o link e escolho "Reagendar", **então** ___ (completar).

#### Dependências
- É bloqueado por **T03** — Restringir permissões (RLS) de leitura e alteração de agendamentos

#### 🧩 Para completar no refinamento
- [ ] Completar o benefício ("para...") da história
- [ ] Escrever critérios de aceite no formato Dado / Quando / Então (incluindo cenário de erro)
- [ ] Estimar em story points (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Identificar dependências e criar os links "bloqueia / é bloqueado por"
- [ ] Definir com a stakeholder: a cliente pode reagendar quantas vezes? Até quantas horas antes?
- [ ] Pensar: o reagendamento deve atualizar o evento no Google Agenda da profissional? (ver S28)

_Ref. backlog: S08_

### S09 · Política de antecedência mínima para cancelar ou reagendar

`Story` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: cliente, regra-de-negocio

#### História
Como **profissional**, quero **definir uma antecedência mínima para a cliente cancelar pelo link**, para **não ficar com horário vazio em cima da hora**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### 🧩 Para completar no refinamento
- [ ] Entrevistar a stakeholder: qual antecedência faz sentido? (ex.: 12h, 24h)
- [ ] Escrever os critérios de aceite: o que a cliente vê quando está fora do prazo?
- [ ] Decidir se o prazo é configurável na tela de Configurações ou fixo
- [ ] Estimar em story points
- [ ] Avaliar dependência com S08 (reagendamento) — devem seguir a mesma regra?

_Ref. backlog: S09_

---

## EP2 — Gestão da agenda pela profissional

**Status:** Em andamento · **Objetivo:** Dar à profissional controle total da agenda: ver, criar, reagendar, cancelar e concluir atendimentos. · **Métrica:** Tempo gasto por dia organizando a agenda.

### S10 · Visualizar a agenda com filtros por período e paginação

`Story` · **Concluído** · Prioridade: Highest · Pontos: 5 · Labels: admin, mvp

#### História
Como **profissional**, quero **ver meus atendimentos filtrados por dia ou semana**, para **me organizar e saber quem vou atender**.

#### Critérios de aceite
1. **Dado** que estou logada no painel, **quando** abro a Agenda, **então** vejo os atendimentos confirmados ordenados por data e horário.
2. **Dado** que filtro por "semana", **quando** a lista atualiza, **então** vejo de domingo a sábado da semana atual.
3. **Dado** que existem muitos atendimentos, **quando** a lista carrega, **então** ela é paginada.

#### Notas técnicas
AgendaPage.tsx — commits 0da3492 e f722843.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S10_

### S11 · Criar agendamento manual (inclusive fora do horário e combos)

`Story` · **Concluído** · Prioridade: High · Pontos: 5 · Labels: admin

#### História
Como **profissional**, quero **cadastrar um atendimento que a cliente marcou comigo pelo WhatsApp**, para **manter toda a agenda em um só lugar**.

#### Critérios de aceite
1. **Dado** que preencho serviço, nome, telefone, data e horário, **quando** salvo, **então** o agendamento é criado, sincronizado com o Google Agenda e o WhatsApp da cliente abre com a mensagem.
2. **Dado** que escolho um horário fora do expediente, **quando** salvo, **então** o sistema permite (encaixe), desde que não haja conflito com outro atendimento.
3. **Dado** que há conflito com outro atendimento, **quando** salvo, **então** o sistema avisa e não cria.
4. **Dado** que escolho um combo, **quando** salvo, **então** as 4 sessões são criadas.

#### Notas técnicas
Commits 695daf7 e 095b4b8.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S11_

### S12 · Reagendar um atendimento pelo painel

`Story` · **Concluído** · Prioridade: High · Pontos: 3 · Labels: admin

#### História
Como **profissional**, quero **mudar data e horário de um atendimento**, para **acomodar pedidos de troca das clientes**.

#### Critérios de aceite
1. **Dado** que abro "Reagendar" em um atendimento, **quando** escolho nova data e horário livres e salvo, **então** o atendimento é atualizado e o evento do Google Agenda é atualizado.
2. **Dado** que não escolho data ou horário, **quando** salvo, **então** vejo "Selecione a nova data e horário.".

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S12_

### S13 · Cancelar e reativar atendimentos

`Story` · **Concluído** · Prioridade: Medium · Pontos: 2 · Labels: admin

#### História
Como **profissional**, quero **cancelar um atendimento e, se necessário, reativá-lo**, para **corrigir enganos sem precisar recriar o agendamento**.

#### Critérios de aceite
1. **Dado** que cancelo um atendimento e confirmo, **quando** a ação termina, **então** o status vira "cancelado" e o evento sai do Google Agenda.
2. **Dado** que reativo um atendimento cancelado, **quando** confirmo, **então** ele volta a "confirmado" se o horário ainda estiver livre.

#### Notas técnicas
Commit 031ce32.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S13_

### S14 · Concluir atendimento e pedir avaliação no Google Maps

`Story` · **Concluído** · Prioridade: Medium · Pontos: 3 · Labels: admin, marketing

#### História
Como **profissional**, quero **marcar o atendimento como concluído e já pedir uma avaliação**, para **aumentar as avaliações do salão no Google**.

#### Critérios de aceite
1. **Dado** que clico em "Concluir", **quando** a ação termina, **então** o status vira "concluído" e abre o WhatsApp da cliente com a mensagem e o link de avaliação.

#### Notas técnicas
Commits c78fbeb, 687b651, 675ee29.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S14_

### S15 · Histórico de atendimentos concluídos com paginação

`Story` · **Concluído** · Prioridade: Low · Pontos: 3 · Labels: admin

#### História
Como **profissional**, quero **consultar atendimentos já realizados**, para **saber o que cada cliente já fez**.

#### Critérios de aceite
1. **Dado** que abro o Histórico, **quando** a página carrega, **então** vejo os concluídos, do mais recente ao mais antigo, paginados.

#### Notas técnicas
HistoryPage.tsx — commit b4cf8fd.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S15_

### S16 · Marcar falta (no-show) da cliente

`Story` · **Backlog / A fazer** · Prioridade: High · Pontos: ❓ estimar · Labels: admin, nova-funcionalidade

#### História
Como **profissional**, quero **registrar quando a cliente não comparece**, para **___**.

#### Critérios de aceite
1. **Dado** que o horário do atendimento já passou, **quando** clico em "Faltou", **então** ___ (completar).

#### Notas técnicas
Impacto técnico: hoje o campo status só aceita confirmed | cancelled | completed (CHECK no banco) → precisa de migração.

#### 🧩 Para completar no refinamento
- [ ] Completar o benefício ("para...") da história
- [ ] Escrever critérios de aceite no formato Dado / Quando / Então (incluindo cenário de erro)
- [ ] Estimar em story points (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Identificar dependências e criar os links "bloqueia / é bloqueado por"
- [ ] Definir com a stakeholder: o que acontece com uma cliente que falta 2 vezes?
- [ ] Verificar impacto na S17 (ficha da cliente) e na S18 (faturamento)

_Ref. backlog: S16_

### S17 · Ficha da cliente com histórico de atendimentos

`Story` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: admin, nova-funcionalidade

#### História
Como **profissional**, quero **abrir a ficha de uma cliente e ver tudo o que ela já fez comigo**, para **oferecer um atendimento personalizado**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### 🧩 Para completar no refinamento
- [ ] Escrever os critérios de aceite (o que aparece na ficha? quantidade de visitas, último serviço, faltas, observações?)
- [ ] Decidir como identificar a cliente: pelo telefone? (hoje não existe tabela de clientes)
- [ ] Avaliar se a história está grande demais e precisa ser quebrada (dica: técnica de split por "fluxo de dados")
- [ ] Estimar em story points
- [ ] Mapear dependência com S16 (faltas)

_Ref. backlog: S17_

### S18 · Painel de faturamento do mês

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: admin, ideia-stakeholder

#### História
Como **___**, quero **___**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Ideia levantada pela stakeholder: "queria saber quanto ganhei no mês". Card ainda é só uma ideia.

#### 🧩 Para completar no refinamento
- [ ] Transformar a ideia em história: Como ___, quero ___, para ___
- [ ] Descobrir com a stakeholder quais números importam (total do mês, por serviço, comparação com mês anterior?)
- [ ] Escrever critérios de aceite
- [ ] Avaliar: os valores de combos devem ser divididos pelas 4 sessões ou contados no dia da compra?
- [ ] Estimar e priorizar (MoSCoW: Must / Should / Could / Won't)

_Ref. backlog: S18_

### T05 · Trocar alert()/confirm() do navegador por avisos visuais do próprio sistema

`Task` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: usabilidade, admin

#### História
Como **profissional**, quero **ver mensagens de sucesso e erro bonitas e consistentes**, para **ter uma experiência mais profissional no celular**.

#### Critérios de aceite
1. **Dado** que salvo um agendamento com sucesso, **quando** a ação termina, **então** vejo um aviso (toast) verde que some sozinho em alguns segundos.

#### Notas técnicas
Hoje existem ~15 chamadas de alert()/confirm() em AgendaPage, BlocksPage, ServicesPage e BookingPage.

#### 🧩 Para completar no refinamento
- [ ] Escrever critério para mensagem de erro e para confirmação de ações destrutivas (excluir/cancelar)
- [ ] Estimar em story points
- [ ] Definir se vale fazer em todas as telas de uma vez ou por tela (fatiamento)

_Ref. backlog: T05_

---

## EP3 — Catálogo de serviços e combos

**Status:** Concluído · **Objetivo:** Manter serviços, preços, durações e pacotes de 4 sessões sempre atualizados no site. · **Métrica:** Serviços com preço e duração corretos (zero divergência com o salão).

### S19 · Cadastrar, editar, ativar e excluir serviços

`Story` · **Concluído** · Prioridade: Highest · Pontos: 3 · Labels: admin, mvp

#### História
Como **profissional**, quero **manter meus serviços com nome, descrição, duração e preço**, para **que o site mostre sempre a informação correta**.

#### Critérios de aceite
1. **Dado** que preencho nome, duração e preço, **quando** salvo, **então** o serviço aparece no site de agendamento.
2. **Dado** que falta um campo obrigatório, **quando** salvo, **então** vejo "Preencha todos os campos obrigatórios.".
3. **Dado** que desativo um serviço, **quando** a cliente acessa o site, **então** o serviço não aparece mais.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S19_

### S20 · Cadastrar combos de 4 sessões

`Story` · **Concluído** · Prioridade: High · Pontos: 5 · Labels: admin, combo

#### História
Como **profissional**, quero **montar pacotes com um serviço para cada uma das 4 sessões e um preço fechado**, para **vender pacotes e fidelizar clientes**.

#### Critérios de aceite
1. **Dado** que escolho os serviços das sessões 1 a 4 e o preço total, **quando** salvo, **então** o combo aparece no site.
2. **Dado** que um serviço está em uso por um combo, **quando** tento excluí-lo, **então** o banco impede a exclusão (ON DELETE RESTRICT).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S20_

### S21 · Ativar ou desativar o pagamento online por serviço

`Story` · **Concluído** · Prioridade: Medium · Pontos: 2 · Labels: admin, pagamento

#### História
Como **profissional**, quero **escolher quais serviços oferecem pagamento antecipado**, para **cobrar antes só onde faz sentido**.

#### Critérios de aceite
1. **Dado** que marco "Habilitar pagamento" em um serviço, **quando** a cliente agenda esse serviço, **então** a sugestão de pagamento aparece na confirmação.
2. **Dado** que o serviço não tem pagamento habilitado, **quando** a cliente agenda, **então** nenhum modal de pagamento aparece.

#### Notas técnicas
Commit 940e29c (campo enable_payment).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S21_

### S22 · Mostrar fotos dos serviços no catálogo

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: cliente, nova-funcionalidade

#### História
Como **cliente**, quero **ver fotos de resultados de cada serviço**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### 🧩 Para completar no refinamento
- [ ] Completar o benefício ("para...") da história
- [ ] Escrever critérios de aceite no formato Dado / Quando / Então (incluindo cenário de erro)
- [ ] Estimar em story points (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Identificar dependências e criar os links "bloqueia / é bloqueado por"
- [ ] Spike técnico: onde guardar as imagens? (Supabase Storage?) e qual tamanho máximo?
- [ ] Perguntar à stakeholder: quantas fotos por serviço? ela tem fotos com autorização das clientes?

_Ref. backlog: S22_

---

## EP4 — Disponibilidade, horários e bloqueios

**Status:** Em andamento · **Objetivo:** Garantir que só apareçam horários em que a profissional realmente pode atender. · **Métrica:** Número de conflitos / encaixes errados por mês.

### S23 · Configurar horário de funcionamento por dia da semana

`Story` · **Concluído** · Prioridade: Highest · Pontos: 3 · Labels: admin, mvp

#### História
Como **profissional**, quero **definir abertura, fechamento e folga de cada dia**, para **que o site só ofereça horários em que eu trabalho**.

#### Critérios de aceite
1. **Dado** que defino sábado das 08:00 às 18:00, **quando** salvo, **então** o site oferece horários de sábado dentro desse intervalo.
2. **Dado** que desabilito o domingo, **quando** a cliente vê o calendário, **então** os domingos ficam indisponíveis.

#### Notas técnicas
Tabela settings, chave working_hours.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S23_

### S24 · Bloquear um dia inteiro ou um intervalo de horário

`Story` · **Concluído** · Prioridade: High · Pontos: 3 · Labels: admin, mvp

#### História
Como **profissional**, quero **bloquear feriados, folgas e compromissos**, para **não receber agendamentos nesses momentos**.

#### Critérios de aceite
1. **Dado** que marco "Bloquear o dia inteiro", **quando** salvo, **então** a data fica indisponível no site.
2. **Dado** que bloqueio das 14:00 às 16:00, **quando** a cliente escolhe a data, **então** nenhum horário que se sobreponha ao bloqueio é exibido.
3. **Dado** que não informo início e fim de um bloqueio parcial, **quando** salvo, **então** vejo "Informe o horário de início e fim.".

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S24_

### S25 · Expirar automaticamente bloqueios de datas passadas

`Task` · **Concluído** · Prioridade: Low · Pontos: 1 · Labels: automacao

#### História
Como **profissional**, quero **que bloqueios antigos saiam da lista sozinhos**, para **a tela de Bloqueios mostrar só o que importa**.

#### Critérios de aceite
1. **Dado** que existe um bloqueio de ontem, **quando** o job diário roda às 00:10, **então** o bloqueio fica inativo.

#### Notas técnicas
supabase/cron/expire_blocked_slots.sql (pg_cron).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S25_

### S26 · Intervalo de preparo entre atendimentos

`Story` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: admin, regra-de-negocio

#### História
Como **profissional**, quero **ter alguns minutos livres entre um atendimento e outro**, para **limpar e preparar o espaço sem atrasar a próxima cliente**.

#### Critérios de aceite
1. **Dado** que o intervalo configurado é 15 min e há atendimento até 15:00, **quando** a cliente consulta horários, **então** ___ (completar: qual o primeiro horário exibido?).

#### 🧩 Para completar no refinamento
- [ ] Completar o critério acima e adicionar: o intervalo vale para encaixes manuais?
- [ ] Definir se o intervalo é global ou por serviço
- [ ] Estimar em story points
- [ ] Identificar dependência: afeta getAvailableSlots (S02) e hasAppointmentConflict (S11)

_Ref. backlog: S26_

### S27 · Lista de espera para dias lotados

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: 13 · Labels: cliente, nova-funcionalidade, precisa-quebrar

#### História
Como **cliente**, quero **entrar numa lista de espera quando o dia que quero está lotado e ser avisada se abrir vaga**, para **conseguir horário sem ficar olhando o site**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Estimada em 13 pontos = grande demais para uma sprint. Exercício: quebrar em histórias menores.

#### 🧩 Para completar no refinamento
- [ ] Quebrar a história (split) em 2 a 4 histórias menores — ex.: (1) entrar na lista, (2) profissional vê a lista, (3) aviso quando um horário é cancelado
- [ ] Escrever critérios de aceite para cada parte
- [ ] Reestimar cada parte
- [ ] Mapear dependências: o aviso depende do lembrete automático por WhatsApp (S31)?

_Ref. backlog: S27_

---

## EP5 — Comunicação e integrações (WhatsApp e Google Agenda)

**Status:** Em andamento · **Objetivo:** Reduzir esquecimentos e faltas mantendo cliente e profissional avisadas. · **Métrica:** Taxa de faltas (no-show).

### S28 · Sincronizar agendamentos com o Google Agenda da profissional

`Story` · **Concluído** · Prioridade: High · Pontos: 5 · Labels: integracao, google-agenda

#### História
Como **profissional**, quero **que cada agendamento apareça no meu Google Agenda com lembrete 1h antes**, para **não precisar abrir o painel para lembrar dos atendimentos**.

#### Critérios de aceite
1. **Dado** que uma cliente agenda pelo site, **quando** o agendamento é salvo, **então** um evento com lembrete de 1h é criado no Google Agenda.
2. **Dado** que o agendamento é cancelado, **quando** a ação termina, **então** o evento é removido.
3. **Dado** que um combo é cancelado, **quando** a ação termina, **então** os 4 eventos são removidos.

#### Notas técnicas
Edge Function supabase/functions/calendar-sync (conta de serviço Google).

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S28_

### S29 · Resumo diário da agenda às 9h

`Story` · **Concluído** · Prioridade: Medium · Pontos: 3 · Labels: integracao, google-agenda

#### História
Como **profissional**, quero **receber às 9h um resumo com todos os atendimentos do dia**, para **começar o dia sabendo o que me espera**.

#### Critérios de aceite
1. **Dado** que há atendimentos no dia, **quando** o job diário roda, **então** é criado/atualizado um evento "agenda do dia" com a lista de clientes e horários.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S29_

### S30 · Mensagem de WhatsApp pré-preenchida após agendar

`Story` · **Concluído** · Prioridade: Medium · Pontos: 2 · Labels: integracao, whatsapp

#### História
Como **cliente**, quero **enviar meu agendamento para a profissional pelo WhatsApp com um clique**, para **ela ficar sabendo na hora**.

#### Critérios de aceite
1. **Dado** que estou na confirmação, **quando** toco em enviar pelo WhatsApp, **então** o WhatsApp abre com serviço, data e horário já escritos.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S30_

### S31 · Lembrete automático para a cliente 24h antes do atendimento

`Story` · **Em andamento** · Prioridade: High · Pontos: 5 · Labels: integracao, whatsapp, reduzir-faltas

#### História
Como **cliente**, quero **receber um lembrete no dia anterior**, para **não esquecer o horário (e reduzir faltas)**.

#### Critérios de aceite
1. **Dado** que tenho atendimento confirmado amanhã às 15h, **quando** chega hoje às 15h, **então** recebo uma mensagem com data, horário, endereço e link para cancelar.
2. **Dado** que meu atendimento foi cancelado, **quando** chega o horário do lembrete, **então** ___ (completar).

#### Dependências
- É bloqueado por **SP1** — Spike: avaliar API de WhatsApp para envio automático (custo e viabilidade)

#### Notas técnicas
Em andamento, mas depende da decisão do Spike SP1 (qual API de WhatsApp usar).

#### 🧩 Para completar no refinamento
- [ ] Completar o 2º critério de aceite
- [ ] Adicionar critério: e se o agendamento foi feito com menos de 24h de antecedência?
- [ ] Criar subtarefas técnicas (job agendado, template de mensagem, registro de envio)
- [ ] Reestimar após o resultado do Spike SP1

_Ref. backlog: S31_

### SP1 · Spike: avaliar API de WhatsApp para envio automático (custo e viabilidade)

`Task` · **Backlog / A fazer** · Prioridade: High · Pontos: ❓ estimar · Labels: spike, whatsapp

#### História
Como **___**, quero **___**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Spike = investigação com tempo limitado (timebox). Resultado esperado: uma recomendação, não código em produção.

#### 🧩 Para completar no refinamento
- [ ] Definir o timebox (ex.: 1 dia)
- [ ] Listar opções a comparar (ex.: WhatsApp Cloud API oficial, provedores terceiros)
- [ ] Definir os critérios de comparação: custo por mensagem, aprovação de template, facilidade
- [ ] Definir o entregável (ex.: comentário neste card com a decisão)

_Ref. backlog: SP1_

---

## EP6 — Pagamento online (Mercado Pago)

**Status:** Em andamento · **Objetivo:** Permitir pagamento antecipado para reduzir faltas e facilitar o caixa. · **Métrica:** Percentual de atendimentos pagos antecipadamente.

### S32 · Pagar o atendimento via Mercado Pago após agendar

`Story` · **Concluído** · Prioridade: Medium · Pontos: 5 · Labels: pagamento, mercado-pago

#### História
Como **cliente**, quero **pagar antecipadamente pelo Mercado Pago (Pix ou cartão)**, para **chegar no salão sem me preocupar com pagamento**.

#### Critérios de aceite
1. **Dado** que o serviço tem pagamento habilitado, **quando** a confirmação abre, **então** vejo uma sugestão de pagamento com o valor.
2. **Dado** que clico em pagar, **quando** a preferência é criada, **então** sou levada ao Checkout Pro do Mercado Pago.
3. **Dado** que prefiro pagar no salão, **quando** clico em pular, **então** o modal fecha e o agendamento continua válido.

#### Notas técnicas
api/create-payment-preference.ts — commit 1ec9606.

#### Definition of Done
- [x] Critérios de aceite validados
- [x] Testado em celular (Android e iPhone)
- [x] Validado com a stakeholder
- [x] Publicado em produção (Vercel)

_Ref. backlog: S32_

### S33 · Registrar o status do pagamento no agendamento (webhook)

`Story` · **Em andamento** · Prioridade: High · Pontos: ❓ estimar · Labels: pagamento, mercado-pago

#### História
Como **profissional**, quero **ver na agenda quais atendimentos já foram pagos**, para **não cobrar duas vezes e saber quanto vou receber no salão**.

#### Critérios de aceite
1. **Dado** que a cliente pagou pelo Mercado Pago, **quando** o Mercado Pago envia a notificação, **então** o agendamento fica marcado como "pago".
2. **Dado** que o pagamento foi recusado, **quando** chega a notificação, **então** ___ (completar).

#### Notas técnicas
Hoje não existe webhook nem coluna de status de pagamento: o sistema não sabe se a cliente pagou.

#### 🧩 Para completar no refinamento
- [ ] Completar o critério do pagamento recusado e adicionar o de pagamento estornado
- [ ] Estimar em story points (card já está em andamento sem estimativa — o que isso indica?)
- [ ] Criar subtarefas: migração da coluna, endpoint de webhook, validação da assinatura, selo "pago" na Agenda

_Ref. backlog: S33_

### S34 · Sinal obrigatório para confirmar combos

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: pagamento, combo, regra-de-negocio

#### História
Como **profissional**, quero **exigir um sinal para confirmar um combo de 4 sessões**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Dependências
- É bloqueado por **S33** — Registrar o status do pagamento no agendamento (webhook)

#### 🧩 Para completar no refinamento
- [ ] Completar o benefício ("para...") da história
- [ ] Escrever critérios de aceite no formato Dado / Quando / Então (incluindo cenário de erro)
- [ ] Estimar em story points (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Identificar dependências e criar os links "bloqueia / é bloqueado por"
- [ ] Perguntar à stakeholder: valor do sinal (fixo ou %)? Devolve se cancelar?

_Ref. backlog: S34_

---

## EP7 — Segurança e confiabilidade

**Status:** Em andamento · **Objetivo:** Proteger os dados das clientes e evitar agendamentos duplicados ou alterados por terceiros. · **Métrica:** Endpoints públicos sem autenticação: meta = 0.

### T01 · Impedir dois agendamentos no mesmo horário (validação no servidor)

`Story` · **Backlog / A fazer** · Prioridade: Highest · Pontos: 5 · Labels: seguranca, confiabilidade

#### História
Como **profissional**, quero **que o sistema impeça duas clientes de reservarem o mesmo horário ao mesmo tempo**, para **nunca ter dois atendimentos sobrepostos**.

#### Critérios de aceite
1. **Dado** que duas clientes escolhem o mesmo horário quase ao mesmo tempo, **quando** ambas confirmam, **então** apenas a primeira é salva e a segunda vê "esse horário acabou de ser reservado, escolha outro".

#### Notas técnicas
Hoje a checagem de conflito acontece só no navegador (getAvailableSlots). O banco aceita qualquer insert.

#### 🧩 Para completar no refinamento
- [ ] Adicionar critério para combos (e se só 1 das 4 sessões conflitar?)
- [ ] Revisar a estimativa com o time após entender a solução (constraint no banco x função RPC)

_Ref. backlog: T01_

### T02 · Proteger endpoints administrativos da API com autenticação

`Task` · **Em andamento** · Prioridade: Highest · Pontos: 3 · Labels: seguranca

#### História
Como **dona do sistema**, quero **que apenas a profissional autenticada consiga criar ou excluir agendamentos via API**, para **evitar que terceiros apaguem ou criem agendamentos**.

#### Critérios de aceite
1. **Dado** que faço uma requisição sem token para /api/delete-appointment-by-name, **quando** o servidor responde, **então** recebo 401 e nada é apagado.
2. **Dado** que faço uma requisição sem token para /api/create-appointment, **quando** o servidor responde, **então** recebo 401.
3. **Dado** que o token é inválido, **quando** chamo /api/cleanup-test, **então** recebo 401 sem que a resposta exiba o token enviado.

#### Notas técnicas
Endpoints hoje sem autenticação: create-appointment, delete-appointment-by-name, migrate-enable-payment, manual-cleanup.

_Ref. backlog: T02_

### T03 · Restringir permissões (RLS) de leitura e alteração de agendamentos

`Story` · **Backlog / A fazer** · Prioridade: High · Pontos: ❓ estimar · Labels: seguranca, banco

#### História
Como **cliente**, quero **que meu nome e telefone não possam ser lidos ou alterados por outras pessoas**, para **ter meus dados protegidos (LGPD)**.

#### Critérios de aceite
1. **Dado** que sou uma visitante sem login, **quando** tento alterar um agendamento que não é meu, **então** ___ (completar).

#### Notas técnicas
Hoje as políticas appointments_read_public e appointments_update_public liberam leitura e alteração para qualquer um.

#### 🧩 Para completar no refinamento
- [ ] Completar os critérios de aceite (leitura, alteração, cancelamento pelo token)
- [ ] Estimar em story points
- [ ] Mapear o que quebra: CancelPage, BookingPage (consulta de horários ocupados) — quais telas dependem dessa permissão?
- [ ] Confirmar o link de dependência com S08 (reagendar pelo link)

_Ref. backlog: T03_

### T04 · Remover scripts e endpoints de teste/diagnóstico de produção

`Task` · **Backlog / A fazer** · Prioridade: Low · Pontos: 1 · Labels: divida-tecnica

#### História
Como **___**, quero **___**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Candidatos: delete-test-appointment.ts, api/cleanup-test.ts, api/manual-cleanup.ts, api/migrate-enable-payment.ts.

#### 🧩 Para completar no refinamento
- [ ] Escrever critério de aceite (ex.: "Dado o deploy, Quando acesso /api/cleanup-test, Então recebo 404")
- [ ] Discutir no refinamento: esta tarefa deveria ser parte da T02? (evitar cards duplicados)

_Ref. backlog: T04_

### B01 · Atendimento de serviço excluído passa a ocupar 60 min na agenda

`Bug` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: bug, agenda

#### História
Como **___**, quero **___**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Quando um serviço é excluído, o agendamento fica com service_id = NULL e o cálculo de horários assume 60 min (utils.ts, "?? 60"). Um atendimento de 120 min liberaria horário indevidamente.

#### 🧩 Para completar no refinamento
- [ ] Escrever os passos para reproduzir (1, 2, 3...)
- [ ] Escrever resultado esperado x resultado atual
- [ ] Definir severidade e prioridade
- [ ] Estimar (bug também se estima?) — discutir no refinamento

_Ref. backlog: B01_

---

## EP8 — Fidelização e experiência da cliente

**Status:** Backlog / A fazer · **Objetivo:** Fazer a cliente voltar mais vezes e indicar o salão. · **Métrica:** Taxa de retorno de clientes em 60 dias.

### S35 · Agendar de novo com 1 clique (repetir o último serviço)

`Story` · **Backlog / A fazer** · Prioridade: Medium · Pontos: ❓ estimar · Labels: cliente, nova-funcionalidade

#### História
Como **cliente**, quero **repetir meu último serviço sem preencher tudo de novo**, para **agendar mais rápido**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### 🧩 Para completar no refinamento
- [ ] Escrever critérios de aceite no formato Dado / Quando / Então (incluindo cenário de erro)
- [ ] Estimar em story points (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Identificar dependências e criar os links "bloqueia / é bloqueado por"
- [ ] Definir como reconhecer a cliente sem login (telefone? link enviado no WhatsApp?)

_Ref. backlog: S35_

### S36 · Programa de fidelidade (a cada X atendimentos, um benefício)

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: fidelizacao, ideia-stakeholder

#### História
Como **___**, quero **___**, para **___**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Notas técnicas
Ideia em aberto da stakeholder.

#### 🧩 Para completar no refinamento
- [ ] Escrever a história no formato Como / Quero / Para
- [ ] Entrevistar a stakeholder: qual o benefício? a cada quantos atendimentos?
- [ ] Escrever critérios de aceite
- [ ] Identificar dependência com S17 (ficha da cliente)
- [ ] Estimar e priorizar

_Ref. backlog: S36_

### S37 · Mensagem de aniversário com cupom

`Story` · **Backlog / A fazer** · Prioridade: Low · Pontos: ❓ estimar · Labels: fidelizacao, whatsapp

#### História
Como **profissional**, quero **enviar uma mensagem de parabéns com um desconto**, para **trazer a cliente de volta no mês do aniversário**.

#### Critérios de aceite
_(nenhum critério escrito ainda)_

#### Dependências
- É bloqueado por **SP1** — Spike: avaliar API de WhatsApp para envio automático (custo e viabilidade)

#### 🧩 Para completar no refinamento
- [ ] Hoje não guardamos data de nascimento: o que precisa mudar no agendamento? (nova história?)
- [ ] Escrever critérios de aceite
- [ ] Estimar
- [ ] Avaliar LGPD: precisa de consentimento para guardar a data?

_Ref. backlog: S37_
