// Controle de Autenticação, Registro, Verificação de E-mail e Persistência
document.addEventListener("DOMContentLoaded", () => {
    // Alternar entre formulários
    const goToRegister = document.getElementById("go-to-register");
    const goToLogin = document.getElementById("go-to-login");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const authSubtitle = document.getElementById("auth-subtitle");

    if(goToRegister) {
        goToRegister.addEventListener("click", (e) => {
            e.preventDefault();
            loginForm.classList.add("hidden");
            registerForm.classList.remove("hidden");
            authSubtitle.textContent = "Crie sua conta médica unificada";
        });
    }

    if(goToLogin) {
        goToLogin.addEventListener("click", (e) => {
            e.preventDefault();
            registerForm.classList.add("hidden");
            loginForm.classList.remove("hidden");
            authSubtitle.textContent = "Entre na sua conta para acessar suas anotações";
        });
    }

    // REGISTRO DE NOVO USUÁRIO COM ENVIO DE E-MAIL DE CONFIRMAÇÃO
    if(registerForm) {
        registerForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("register-name").value;
            const email = document.getElementById("register-email").value;
            const password = document.getElementById("register-password").value;

            auth.createUserWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    const user = userCredential.user;
                    
                    // Atualiza o perfil com o nome digitado
                    user.updateProfile({ displayName: name }).then(() => {
                        // SOLUÇÃO DO BUG: Envia o e-mail de verificação para o usuário confirmar a conta
                        user.sendEmailVerification()
                            .then(() => {
                                alert("Conta criada com sucesso! Um e-mail de confirmação foi enviado para " + email + ". Verifique sua caixa de entrada/spam antes de continuar.");
                                auth.signOut(); // Desloga até que ele confirme
                                registerForm.reset();
                                goToLogin.click();
                            })
                            .catch((error) => {
                                alert("Erro ao enviar e-mail de confirmação: " + error.message);
                            });
                    });
                })
                .catch((error) => {
                    alert("Erro ao registrar: " + error.message);
                });
        });
    }

    // LOGIN DO USUÁRIO
    if(loginForm) {
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const email = document.getElementById("login-email").value;
            const password = document.getElementById("login-password").value;

            auth.signInWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    const user = userCredential.user;
                    
                    // Validação extra: Só permite continuar se o e-mail estiver validado
                    if (!user.emailVerified) {
                        alert("Por favor, confirme sua conta clicando no link enviado para o seu e-mail antes de acessar a plataforma.");
                        // Opcional: Você pode reenviar o e-mail aqui se desejar
                        auth.signOut();
                    } else {
                        // Sucesso, o observador do Firebase cuidará de abrir o painel
                        console.log("Usuário logado e verificado!");
                    }
                })
                .catch((error) => {
                    alert("Erro ao entrar: " + error.message);
                });
        });
    }

    // LOGOUT
    const btnLogout = document.getElementById("btn-logout");
    if(btnLogout) {
        btnLogout.addEventListener("click", () => {
            auth.signOut().then(() => {
                window.location.reload();
            });
        });
    }

    // OBSERVADOR DE ESTADO DO USUÁRIO (Monitora login e sincronização entre dispositivos)
    auth.onAuthStateChanged((user) => {
        const authContainer = document.getElementById("auth-container");
        const appContainer = document.getElementById("app-container");
        const userDisplayName = document.getElementById("user-display-name");
        const verificationStatus = document.getElementById("email-verification-status");

        if (user && user.emailVerified) {
            // Usuário logado e e-mail validado -> Mostra Painel
            authContainer.classList.add("hidden");
            appContainer.classList.remove("hidden");
            userDisplayName.textContent = user.displayName || "Médico(a)";
            
            if(verificationStatus) {
                verificationStatus.className = "status-indicator status-verified";
                verificationStatus.innerHTML = '<i class="fa-solid fa-circle-check"></i> Conta Verificada na Nuvem';
            }

            // Carrega os dados salvos do usuário de qualquer dispositivo (Firestore)
            carregarDadosUsuario(user.uid);

        } else {
            // Sem login válido -> Mostra tela de Autenticação
            authContainer.classList.remove("hidden");
            appContainer.classList.add("hidden");
        }
    });
});
