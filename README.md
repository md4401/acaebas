# Açaébas

Site de encomendas da açaiteria **Açaébas**, da Escola Anglo Leonardo da Vinci
(Osasco, SP). O cliente monta o açaí, o pedido é gravado no banco e a mensagem
abre pronta no WhatsApp.

## Como funciona

- `index.html` — site público: monta o pedido e abre o WhatsApp
- `painel.html` — painel do dono (login obrigatório): lista, edita e exporta os pedidos
- Banco: Supabase (Postgres). A chave que aparece no código é **publicável** e só
  consegue **inserir** pedidos — ler, alterar e apagar são bloqueados no servidor.

## Regras de funcionamento

| | Quando |
|---|---|
| Açaí montado na hora | segunda e sexta |
| Entrega de encomenda | segunda a sexta |

Copo de 400 ml, R$ 15, com quantos complementos quiser.

## Rodando localmente

```bash
python -m http.server 8080
```

E abra `http://localhost:8080`.

## Estrutura

```
index.html   painel.html    páginas
style.css    painel.css     estilos
script.js    painel.js      lógica
intro.js                    abertura (roda antes de desenhar a página)
img/                        logo e fotos
_headers  vercel.json       cabeçalhos de segurança da hospedagem
```
