/* js/app.js */

// Estado global em memória para simular dados durante a navegação
// Como não há banco de dados ou localStorage ativo (por escolha do usuário),
// estes dados permanecem vivos apenas na aba atual do navegador.
window.crmState = {
    clientes: [
        {
            id: 1,
            nome: "Mariana Silva Ribeiro",
            telefone: "(11) 98765-4321",
            email: "mariana.ribeiro@email.com",
            cep: "01310-100",
            logradouro: "Avenida Paulista",
            numero: "1000",
            complemento: "Apto 42",
            bairro: "Bela Vista",
            localidade: "São Paulo",
            uf: "SP"
        },
        {
            id: 2,
            nome: "Carlos Eduardo Souza",
            telefone: "(19) 99123-4567",
            email: "carlos.souza@email.com",
            cep: "13010-000",
            logradouro: "Rua General Osório",
            numero: "450",
            complemento: "",
            bairro: "Centro",
            localidade: "Campinas",
            uf: "SP"
        },
        {
            id: 3,
            nome: "Ana Beatriz Ramos",
            telefone: "(15) 99789-0123",
            email: "ana.ramos@email.com",
            cep: "18201-640",
            logradouro: "Rua Joaquim Vieira do Amaral",
            numero: "77",
            complemento: "Casa A",
            bairro: "Jardim Itália",
            localidade: "Itapetininga",
            uf: "SP"
        }
    ],
    pets: [
        {
            id: 1,
            nome: "Thor",
            especie: "dog",
            raca: "Golden Retriever",
            idade: "3 anos",
            peso: "32kg",
            donoId: 1 // Vinculado a Mariana
        },
        {
            id: 2,
            nome: "Luna",
            especie: "cat",
            raca: "Siamês",
            idade: "2 anos",
            peso: "4.2kg",
            donoId: 1 // Vinculado a Mariana
        },
        {
            id: 3,
            nome: "Pipoca",
            especie: "dog",
            raca: "Poodle",
            idade: "8 anos",
            peso: "6.5kg",
            donoId: 2 // Vinculado a Carlos
        },
        {
            id: 4,
            nome: "Mel",
            especie: "bird",
            raca: "Calopsita",
            idade: "1 ano",
            peso: "90g",
            donoId: 3 // Vinculado a Ana Beatriz
        }
    ],
    agendamentos: [
        {
            id: 1,
            data: "2026-06-21",
            horario: "09:00",
            petId: 1, // Thor
            clienteId: 1, // Mariana
            tipo: "vacina",
            status: "agendado"
        },
        {
            id: 2,
            data: "2026-06-21",
            horario: "10:30",
            petId: 3, // Pipoca
            clienteId: 2, // Carlos
            tipo: "emergência",
            status: "confirmado"
        },
        {
            id: 3,
            data: "2026-06-22",
            horario: "14:00",
            petId: 2, // Luna
            clienteId: 1, // Mariana
            tipo: "rotina",
            status: "agendado"
        }
    ]
};

// Ao carregar o documento, inicializa as funções comuns
document.addEventListener("DOMContentLoaded", () => {
    // Configura o menu hambúrguer para dispositivos móveis
    initMobileMenu();
    
    // Tenta persistir os dados na SessionStorage apenas para que a navegação
    // entre diferentes páginas (.html) não perca os dados inseridos pelo usuário.
    // Isso evita usar localStorage permanente, mas garante que se o usuário
    // cadastrar um cliente e for para a tela de pets, o cliente estará no select.
    sincronizarComSessionStorage();
});

/**
 * Controla a abertura e fechamento da barra lateral (sidebar) no celular/tablet.
 */
function initMobileMenu() {
    const toggleBtn = document.querySelector(".mobile-menu-toggle");
    const sidebar = document.querySelector(".sidebar");
    
    if (toggleBtn && sidebar) {
        toggleBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("open");
        });
        
        // Fecha a sidebar se clicar fora dela quando estiver aberta
        document.addEventListener("click", (e) => {
            if (sidebar.classList.contains("open") && !sidebar.contains(e.target) && e.target !== toggleBtn) {
                sidebar.classList.remove("open");
            }
        });
    }
}

/**
 * Salva e recupera os dados na SessionStorage para dar a sensação de sistema
 * vivo ao alternar de tela sem precisar de banco de dados ou localStorage persistente.
 * Limpa tudo ao fechar a aba/navegador.
 */
function sincronizarComSessionStorage() {
    const sessionKey = "crm_vet_state";
    
    // Se já existem dados na sessionStorage desta aba, carrega-os
    if (sessionStorage.getItem(sessionKey)) {
        try {
            window.crmState = JSON.parse(sessionStorage.getItem(sessionKey));
        } catch (e) {
            console.error("Erro ao ler dados da sessionStorage:", e);
        }
    } else {
        // Se é o primeiro carregamento, inicializa a sessionStorage com o estado inicial
        sessionStorage.setItem(sessionKey, JSON.stringify(window.crmState));
    }
    
    // Função global que permite que outras páginas atualizem o estado e sincronizem
    window.salvarEstado = function() {
        sessionStorage.setItem(sessionKey, JSON.stringify(window.crmState));
    };
}
