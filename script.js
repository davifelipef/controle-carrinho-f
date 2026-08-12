const TOTAL_NOTEBOOKS = 40;

const API_URL = "https://script.google.com/macros/s/AKfycbyDuRQ4h-W9ZIj3r76bY5SWYyAap4XIHoNVeZt0eDhwFErya8ygIWiAkEF4_6mbGz0nhQ/exec";

const notebooksContainer = document.querySelector("#notebooks");
const selecionadosElement = document.querySelector("#selecionados");
const formEmprestimo = document.querySelector("#form-emprestimo");
const professorInput = document.querySelector("#professor");
const btnEmprestar = document.querySelector("#btn-emprestar");
const btnLimpar = document.querySelector("#btn-limpar");
const emprestimosContainer = document.querySelector("#emprestimos");

const dialogDevolucao = document.querySelector("#dialog-devolucao");
const mensagemDevolucao = document.querySelector("#mensagem-devolucao");
const btnCancelarDevolucao = document.querySelector("#btn-cancelar-devolucao");
const btnConfirmarDevolucao = document.querySelector("#btn-confirmar-devolucao");

const toast = document.querySelector("#toast");

const notebooksSelecionados = new Set();

let emprestimos = [];
let emprestimoParaDevolver = null;
let carregandoEmprestimos = false;
let salvandoEmprestimo = false;
let devolvendoEmprestimo = false;
let toastTimeout;

function criarNotebooks() {
    for (let numero = 1; numero <= TOTAL_NOTEBOOKS; numero++) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "notebook";
        button.textContent = String(numero).padStart(2, "0");
        button.dataset.notebook = numero;

        button.addEventListener("click", () => {
            alternarSelecao(numero, button);
        });

        notebooksContainer.appendChild(button);
    }
}

function alternarSelecao(numero, button) {
    if (salvandoEmprestimo || devolvendoEmprestimo) {
        return;
    }

    if (notebooksSelecionados.has(numero)) {
        notebooksSelecionados.delete(numero);
        button.classList.remove("selected");
    } else {
        notebooksSelecionados.add(numero);
        button.classList.add("selected");
    }

    atualizarSelecionados();
}

function atualizarSelecionados() {
    const notebooks = [...notebooksSelecionados]
        .sort((a, b) => a - b);

    if (notebooks.length === 0) {
        selecionadosElement.textContent =
            "Nenhum notebook selecionado";

        btnEmprestar.disabled = true;
        btnLimpar.disabled = true;

        return;
    }

    selecionadosElement.textContent = notebooks
        .map(numero => String(numero).padStart(2, "0"))
        .join(", ");

    btnEmprestar.disabled = salvandoEmprestimo;
    btnLimpar.disabled = salvandoEmprestimo;
}

function limparSelecao() {
    if (salvandoEmprestimo || devolvendoEmprestimo) {
        return;
    }

    limparSelecaoInterna();
}

function limparSelecaoInterna() {
    notebooksSelecionados.clear();

    document
        .querySelectorAll(".notebook.selected")
        .forEach(button => {
            button.classList.remove("selected");
        });

    atualizarSelecionados();
}

function mostrarToast(mensagem) {
    if (!toast) {
        return;
    }

    clearTimeout(toastTimeout);

    toast.textContent = mensagem;
    toast.classList.add("show");

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

async function carregarEmprestimos() {
    carregandoEmprestimos = true;

    emprestimosContainer.innerHTML = `
        <div class="loading-state">
            <span class="spinner"></span>
            <span>Carregando empréstimos...</span>
        </div>
    `;

    try {
        const resposta = await fetch(
            `${API_URL}?acao=listar`
        );

        if (!resposta.ok) {
            throw new Error(
                "Não foi possível consultar os empréstimos."
            );
        }

        const dados = await resposta.json();

        if (!dados.sucesso) {
            throw new Error(
                dados.erro ||
                "Erro ao consultar os empréstimos."
            );
        }

        emprestimos = dados.emprestimos;

        renderizarEmprestimos();

        console.log(
            "Empréstimos carregados:",
            emprestimos
        );
    } catch (erro) {
        console.error(
            "Erro ao carregar empréstimos:",
            erro
        );

        emprestimosContainer.innerHTML = `
            <p class="empty-state">
                Não foi possível carregar os empréstimos.
                Atualize a página e tente novamente.
            </p>
        `;
    } finally {
        carregandoEmprestimos = false;
    }
}

async function criarEmprestimo(professor, notebooks) {
    const resposta = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
            acao: "criar",
            professor,
            notebooks
        })
    });

    if (!resposta.ok) {
        throw new Error(
            "Não foi possível realizar o empréstimo."
        );
    }

    const dados = await resposta.json();

    if (!dados.sucesso) {
        throw new Error(
            dados.erro ||
            "Não foi possível realizar o empréstimo."
        );
    }

    return dados.emprestimo;
}

async function devolverEmprestimo(id) {
    const resposta = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
            acao: "devolver",
            id
        })
    });

    if (!resposta.ok) {
        throw new Error(
            "Não foi possível registrar a devolução."
        );
    }

    const dados = await resposta.json();

    if (!dados.sucesso) {
        throw new Error(
            dados.erro ||
            "Não foi possível registrar a devolução."
        );
    }

    return dados;
}

function renderizarEmprestimos() {
    if (emprestimos.length === 0) {
        emprestimosContainer.innerHTML = `
            <p class="empty-state">
                Nenhum empréstimo ativo.
            </p>
        `;

        return;
    }

    emprestimosContainer.innerHTML = "";

    emprestimos.forEach(emprestimo => {
        const card = document.createElement("div");

        card.className = "emprestimo";

        const notebooks = emprestimo.notebooks
            .map(numero => String(numero).padStart(2, "0"))
            .join(", ");

        card.innerHTML = `
            <div class="emprestimo-info">
                <strong>
                    Empréstimo #${String(emprestimo.id).padStart(4, "0")}
                </strong>

                <span>
                    Professor: ${emprestimo.professor}
                </span>

                <span>
                    Notebooks: ${notebooks}
                </span>

                <span>
                    Retirada: ${emprestimo.data} às ${emprestimo.horaRetirada}
                </span>
            </div>

            <button
                type="button"
                class="btn-devolver"
                data-id="${emprestimo.id}"
            >
                Devolver
            </button>
        `;

        const btnDevolver =
            card.querySelector(".btn-devolver");

        btnDevolver.addEventListener("click", () => {
            abrirConfirmacaoDevolucao(emprestimo.id);
        });

        emprestimosContainer.appendChild(card);
    });
}

function abrirConfirmacaoDevolucao(id) {
    if (devolvendoEmprestimo) {
        return;
    }

    const emprestimo = emprestimos.find(
        emprestimo => emprestimo.id === id
    );

    if (!emprestimo) {
        return;
    }

    emprestimoParaDevolver = emprestimo;

    const notebooks = emprestimo.notebooks
        .map(numero => String(numero).padStart(2, "0"))
        .join(", ");

    mensagemDevolucao.textContent =
        `Deseja devolver os notebooks ${notebooks}?`;

    dialogDevolucao.showModal();
}

async function confirmarDevolucao() {
    if (!emprestimoParaDevolver || devolvendoEmprestimo) {
        return;
    }

    const id = emprestimoParaDevolver.id;

    devolvendoEmprestimo = true;

    btnCancelarDevolucao.disabled = true;
    btnConfirmarDevolucao.disabled = true;

    btnConfirmarDevolucao.innerHTML = `
        <span class="spinner"></span>
        <span>Devolvendo...</span>
    `;

    try {
        const resultado = await devolverEmprestimo(id);

        console.log("Empréstimo devolvido:", {
            ...emprestimoParaDevolver,
            horaDevolucao: resultado.horaDevolucao
        });

        emprestimos = emprestimos.filter(
            item => item.id !== id
        );

        emprestimoParaDevolver = null;

        dialogDevolucao.close();

        renderizarEmprestimos();

        mostrarToast(
            "Devolução registrada com sucesso!"
        );
    } catch (erro) {
        console.error(
            "Erro ao devolver empréstimo:",
            erro
        );

        alert(
            erro.message ||
            "Não foi possível registrar a devolução."
        );
    } finally {
        devolvendoEmprestimo = false;

        btnCancelarDevolucao.disabled = false;
        btnConfirmarDevolucao.disabled = false;

        btnConfirmarDevolucao.innerHTML =
            "Sim, devolver";
    }
}

formEmprestimo.addEventListener(
    "submit",
    async event => {
        event.preventDefault();

        if (salvandoEmprestimo) {
            return;
        }

        const professor = professorInput.value.trim();

        if (!professor) {
            professorInput.focus();
            return;
        }

        if (professor.length > 100) {
            alert(
                "O nome do professor deve ter no máximo 100 caracteres."
            );

            professorInput.focus();

            return;
        }

        if (notebooksSelecionados.size === 0) {
            return;
        }

        const notebooks = [...notebooksSelecionados]
            .sort((a, b) => a - b);

        salvandoEmprestimo = true;

        professorInput.disabled = true;
        btnLimpar.disabled = true;
        btnEmprestar.disabled = true;

        btnEmprestar.innerHTML = `
            <span class="spinner"></span>
            <span>Salvando...</span>
        `;

        try {
            const emprestimo = await criarEmprestimo(
                professor,
                notebooks
            );

            emprestimos.push(emprestimo);

            console.log(
                "Empréstimo realizado:",
                emprestimo
            );

            renderizarEmprestimos();

            limparSelecaoInterna();
            formEmprestimo.reset();

            mostrarToast(
                "Empréstimo efetuado com sucesso!"
            );
        } catch (erro) {
            console.error(
                "Erro ao realizar empréstimo:",
                erro
            );

            alert(
                erro.message ||
                "Não foi possível realizar o empréstimo."
            );
        } finally {
            salvandoEmprestimo = false;

            professorInput.disabled = false;

            btnEmprestar.innerHTML =
                "Retirar notebooks";

            atualizarSelecionados();
        }
    }
);

btnLimpar.addEventListener(
    "click",
    limparSelecao
);

btnCancelarDevolucao.addEventListener(
    "click",
    () => {
        if (devolvendoEmprestimo) {
            return;
        }

        emprestimoParaDevolver = null;
        dialogDevolucao.close();
    }
);

btnConfirmarDevolucao.addEventListener(
    "click",
    confirmarDevolucao
);

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./sw.js")
            .then(registro => {
                console.log(
                    "Service Worker registrado:",
                    registro.scope
                );
            })
            .catch(erro => {
                console.error(
                    "Erro ao registrar o Service Worker:",
                    erro
                );
            });
    });
}

criarNotebooks();
atualizarSelecionados();

emprestimosContainer.innerHTML = `
    <div class="loading-state">
        <span class="spinner"></span>
        <span>Carregando empréstimos...</span>
    </div>
`;

carregarEmprestimos();