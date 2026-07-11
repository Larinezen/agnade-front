/* js/profissionais.js */

window.profissionaisCached = [];
window.editingProfissionalId = null;

document.addEventListener("DOMContentLoaded", () => {
    initProfissionaisPage();
});

function initProfissionaisPage() {
    renderizarTabelaProfissionais();

    const formProfissional = document.getElementById("form-profissional");
    if (formProfissional) {
        formProfissional.addEventListener("submit", (e) => {
            e.preventDefault();
            salvarNovoProfissional();
        });
    }
}

function switchTab(tabId) {
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));

    document.getElementById(tabId).classList.add("active");
    const btnAtivo = Array.from(document.querySelectorAll(".tab-btn")).find(btn => 
        (tabId === 'tab-listar' && btn.innerText.includes('Listagem')) ||
        (tabId === 'tab-cadastrar' && btn.innerText.includes('Novo') || btn.innerText.includes('Editar'))
    );
    if (btnAtivo) btnAtivo.classList.add("active");

    if (tabId === 'tab-listar') {
        renderizarTabelaProfissionais();
        limparAlertas();
        limparFormularioProfissional();
    }
}

async function renderizarTabelaProfissionais() {
    const tbody = document.querySelector("#table-profissionais tbody");
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><div class="spinner-inline btn-secondary"></div> Carregando profissionais da API...</td></tr>`;

    try {
        const profissionais = await buscarProfissionais();
        window.profissionaisCached = profissionais || [];

        tbody.innerHTML = "";

        if (window.profissionaisCached.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                        </svg>
                        <p>Nenhum profissional cadastrado no sistema.</p>
                    </td>
                </tr>`;
            return;
        }

        window.profissionaisCached.forEach(prof => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="cell-bold">${prof.nomeProfissional || 'Sem nome'}</td>
                <td>${prof.especialidade || 'Não informado'}</td>
                <td>${prof.crmv || 'Não informado'}</td>
                <td>${prof.tel || 'Não informado'}</td>
                <td>${prof.email || 'Não informado'}</td>
                <td>${prof.turno || 'Não informado'}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" onclick="carregarProfissionalParaEdicao(${prof.id})" title="Editar profissional">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn-table btn-table-danger" onclick="excluirProfissionalCli(${prof.id})" title="Excluir profissional">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                <line x1="10" y1="11" x2="10" y2="17"/>
                                <line x1="14" y1="11" x2="14" y2="17"/>
                            </svg>
                        </button>
                    </div>
                </td>`;
            tbody.appendChild(tr);
        });

    } catch (error) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <p style="color: var(--color-error); font-weight: 600;">Falha ao carregar profissionais do servidor.</p>
                    <p style="font-size: 0.85rem; margin-top: 5px;">${error.message}</p>
                </td>
            </tr>`;
    }
}

async function excluirProfissionalCli(id) {
    if (!confirm(`Deseja realmente excluir o profissional selecionado?`)) {
        return;
    }

    try {
        await excluirProfissional(id);
        exibirAlertaGlobal("Profissional excluído com sucesso!", "success");
        renderizarTabelaProfissionais();
    } catch (error) {
        exibirAlertaGlobal(`Erro ao excluir profissional: ${error.message}`, "error");
    }
}

function carregarProfissionalParaEdicao(id) {
    const prof = window.profissionaisCached.find(p => p.id === id);
    if (!prof) return;

    window.editingProfissionalId = id;

    document.getElementById("nome-profissional").value = prof.nomeProfissional || "";
    document.getElementById("telefone-profissional").value = prof.tel || "";
    document.getElementById("email-profissional").value = prof.email || "";
    document.getElementById("especialidade").value = prof.especialidade || "";
    document.getElementById("crmv").value = prof.crmv || "";
    document.getElementById("turno").value = prof.turno || "";

    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar Profissional
        `;
    }

    const submitBtn = document.querySelector("#form-profissional button[type='submit']");
    if (submitBtn) submitBtn.innerText = "Atualizar Profissional";

    switchTab("tab-cadastrar");
}

function limparFormularioProfissional() {
    const form = document.getElementById("form-profissional");
    if (!form) return;

    form.reset();
    document.querySelectorAll(".form-group").forEach(group => group.classList.remove("error"));

    window.editingProfissionalId = null;

    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M20 8v5"/>
            </svg>
            Cadastro de Profissionais
        `;
    }

    const submitBtn = document.querySelector("#form-profissional button[type='submit']");
    if (submitBtn) submitBtn.innerText = "Salvar Profissional";
}

async function salvarNovoProfissional() {
    const camposObrigatorios = ["nome-profissional", "telefone-profissional", "email-profissional", "especialidade", "crmv", "turno"];
    let valido = true;

    camposObrigatorios.forEach(id => {
        const campo = document.getElementById(id);
        const grupo = campo.parentElement;
        if (!campo.value.trim()) {
            grupo.classList.add("error");
            valido = false;
        } else {
            grupo.classList.remove("error");
        }
    });

    if (!valido) {
        exibirAlertaGlobal("Preencha todos os campos obrigatórios.", "error");
        return;
    }

    const profissionalData = {
        nomeProfissional: document.getElementById("nome-profissional").value.trim(),
        tel: document.getElementById("telefone-profissional").value.trim(),
        email: document.getElementById("email-profissional").value.trim(),
        especialidade: document.getElementById("especialidade").value.trim(),
        crmv: document.getElementById("crmv").value.trim(),
        turno: document.getElementById("turno").value.trim()
    };

    const submitBtn = document.querySelector("#form-profissional button[type='submit']");
    const originalText = submitBtn ? submitBtn.innerText : "Salvar Profissional";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "Processando...";
    }

    try {
        if (window.editingProfissionalId) {
            await atualizarProfissional(window.editingProfissionalId, profissionalData);
            exibirAlertaGlobal("Profissional atualizado com sucesso!", "success");
        } else {
            await criarProfissional(profissionalData);
            exibirAlertaGlobal("Profissional cadastrado com sucesso!", "success");
        }

        limparFormularioProfissional();
        setTimeout(() => {
            switchTab("tab-listar");
        }, 1000);
    } catch (error) {
        exibirAlertaGlobal(`Erro ao salvar profissional: ${error.message}`, "error");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = originalText;
        }
    }
}

function exibirAlertaGlobal(mensagem, tipo) {
    const alerta = document.getElementById("global-alert");
    if (!alerta) return;

    alerta.className = `alert-banner ${tipo}`;
    let icone = "";
    if (tipo === "error") {
        icone = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>`;
    } else {
        icone = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12"/>
            </svg>`;
    }

    alerta.innerHTML = `${icone} <span>${mensagem}</span>`;
    alerta.style.display = "flex";
    setTimeout(() => { alerta.style.display = "none"; }, 5000);
}

function limparAlertas() {
    const alerta = document.getElementById("global-alert");
    if (alerta) alerta.style.display = "none";
}
