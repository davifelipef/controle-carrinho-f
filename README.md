# Controle de Notebooks — Carrinho F

PWA para controle de empréstimos e devoluções dos notebooks do Carrinho F.

## Funcionalidades

- Seleção de um ou vários notebooks.
- Registro do nome do professor.
- Registro automático da data e hora da retirada.
- Geração automática do ID do empréstimo.
- Visualização dos empréstimos ativos.
- Confirmação da devolução.
- Registro automático da hora da devolução.
- Histórico armazenado no Google Sheets.
- Instalação como PWA.

## Tecnologias

- HTML
- CSS
- JavaScript
- PWA
- Google Apps Script
- Google Sheets

## Estrutura

O PWA é hospedado no GitHub Pages e utiliza o Google Apps Script como API, com os dados armazenados no Google Sheets.

Cada empréstimo ocupa uma única linha na planilha, independentemente da quantidade de notebooks retirados.
