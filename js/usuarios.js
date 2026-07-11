/* js/usuarios.js */

window.usuariosCached = [];
window.editingUsuarioEmail = null;

document.addEventListener("DOMContentLoaded", () => {
    initUsuariosPage();
});

function initUsuariosPage() {
    renderizarTabelaUsuarios();

    const formUsuario = document.getElementById("form-usuario");
    if (formUsuario) {
        formUsuario.addEventListener("submit", (e) => {
            e.preventDefault();
            salvarNovoUsuario();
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
        renderizarTabelaUsuarios();
        limparAlertas();
        limparFormularioUsuario();
    }
}

async function renderizarTabelaUsuarios() {
    const tbody = document.querySelector("#table-usuarios tbody");
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="spinner-inline btn-secondary"></div> Carregando usuários da API...</td></tr>`;

    try {
        const usuarios = await buscarUsuarios();
        window.usuariosCached = usuarios || [];

        tbody.innerHTML = "";

        if (window.usuariosCached.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4z"/>
                            <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
                        </svg>
                        <p>Nenhum usuário cadastrado no sistema.</p>
                    </td>
                </tr>`;
            return;
        }

        window.usuariosCached.forEach(user => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="cell-bold">${user.nomeUsuario || 'Sem nome'}</td>
                <td>${user.email || 'Não informado'}</td>
                <td>${user.cel || 'Não informado'}</td>
                <td>${user.cargo || 'Não informado'}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" onclick="carregarUsuarioParaEdicao('${encodeURIComponent(user.email)}')" title="Editar usuário">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn-table btn-table-danger" onclick="excluirUsuarioCli('${encodeURIComponent(user.email)}')" title="Excluir usuário">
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
                <td colspan="5" class="empty-state">
                    <p style="color: var(--color-error); font-weight: 600;">Falha ao carregar usuários do servidor.</p>
                    <p style="font-size: 0.85rem; margin-top: 5px;">${error.message}</p>
                </td>
            </tr>`;
    }
}

async function excluirUsuarioCli(emailEncoded) {
    const email = decodeURIComponent(emailEncoded);
    if (!confirm(`Deseja realmente excluir o usuário ${email}?`)) return;

    try {
        await excluirUsuario(email);
        exibirAlertaGlobal("Usuário excluído com sucesso!", "success");
        renderizarTabelaUsuarios();
    } catch (error) {
        exibirAlertaGlobal(`Erro ao excluir usuário: ${error.message}`, "error");
    }
}

function carregarUsuarioParaEdicao(emailEncoded) {
    const email = decodeURIComponent(emailEncoded);
    const user = window.usuariosCached.find(u => u.email === email);
    if (!user) return;

    window.editingUsuarioEmail = user.email;

    document.getElementById("nome-usuario").value = user.nomeUsuario || "";
    document.getElementById("email").value = user.email || "";
    document.getElementById("email").disabled = true;
    document.getElementById("password").value = "";
    document.getElementById("cel").value = user.cel || "";
    document.getElementById("cargo").value = user.cargo || "";

    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar Usuário
        `;
    }

    const submitBtn = document.querySelector("#form-usuario button[type='submit']");
    if (submitBtn) submitBtn.innerText = "Atualizar Usuário";

    switchTab("tab-cadastrar");
}

function limparFormularioUsuario() {
    const form = document.getElementById("form-usuario");
    if (!form) return;

    form.reset();
    document.querySelectorAll(".form-group").forEach(group => group.classList.remove("error"));

    window.editingUsuarioEmail = null;
    const emailField = document.getElementById("email");
    if (emailField) emailField.disabled = false;

    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4z"/>
                <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
            </svg>
            Cadastro de Usuários
        `;
    }

    const submitBtn = document.querySelector("#form-usuario button[type='submit']");
    if (submitBtn) submitBtn.innerText = "Salvar Usuário";
}

async function salvarNovoUsuario() {
    const camposObrigatorios = ["nome-usuario", "email", "cargo", "cel"];
    if (!window.editingUsuarioEmail) camposObrigatorios.push("password");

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

    const usuarioData = {
        nomeUsuario: document.getElementById("nome-usuario").value.trim(),
        email: document.getElementById("email").value.trim(),
        cel: document.getElementById("cel").value.trim(),
        cargo: document.getElementById("cargo").value.trim()
    };

    const senha = document.getElementById("password").value.trim();
    if (senha) {
        usuarioData.password = senha;
    }

    const submitBtn = document.querySelector("#form-usuario button[type='submit']");
    const originalText = submitBtn ? submitBtn.innerText : "Salvar Usuário";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "Processando...";
    }

    try {
        if (window.editingUsuarioEmail) {
            await atualizarUsuario(window.editingUsuarioEmail, usuarioData);
            exibirAlertaGlobal("Usuário atualizado com sucesso!", "success");
        } else {
            await criarUsuario(usuarioData);
            exibirAlertaGlobal("Usuário cadastrado com sucesso!", "success");
        }

        limparFormularioUsuario();
        setTimeout(() => {
            switchTab("tab-listar");
        }, 1000);
    } catch (error) {
        exibirAlertaGlobal(`Erro ao salvar usuário: ${error.message}`, "error");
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
