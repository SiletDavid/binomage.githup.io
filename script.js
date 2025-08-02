class BinomageApp {
  constructor() {
    this.etudiants = JSON.parse(localStorage.getItem("etudiants")) || []
    this.historique = JSON.parse(localStorage.getItem("historique")) || []
    this.init()
  }

  init() {
    this.setupEventListeners()
    this.updateUI()
  }

  setupEventListeners() {
    // Navigation entre les onglets
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        this.switchTab(e.target.dataset.tab)
      })
    })

    // Formulaire d'inscription
    document.getElementById("inscriptionForm").addEventListener("submit", (e) => {
      this.handleInscription(e)
    })

    // Prévisualisation de la photo
    document.getElementById("photo").addEventListener("change", (e) => {
      this.previewPhoto(e)
    })

    // Binômage
    document.getElementById("lancerBinomage").addEventListener("click", () => {
      this.lancerBinomage()
    })

    document.getElementById("nouveauBinomage").addEventListener("click", () => {
      this.resetBinomage()
    })

    // Réinitialiser l'historique
    document.getElementById("resetHistorique").addEventListener("click", () => {
      this.resetHistorique()
    })
  }

  switchTab(tabName) {
    // Désactiver tous les onglets
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.remove("active")
    })
    document.querySelectorAll(".tab-content").forEach((content) => {
      content.classList.remove("active")
    })

    // Activer l'onglet sélectionné
    document.querySelector(`[data-tab="${tabName}"]`).classList.add("active")
    document.getElementById(tabName).classList.add("active")

    // Mettre à jour l'affichage selon l'onglet
    if (tabName === "etudiants") {
      this.afficherEtudiants()
    } else if (tabName === "binomage") {
      this.updateBinomageInfo()
    } else if (tabName === "historique") {
      this.afficherHistorique()
    }
  }

  handleInscription(e) {
    e.preventDefault()

    const nom = document.getElementById("nom").value.trim()
    const prenom = document.getElementById("prenom").value.trim()
    const niveau = document.getElementById("niveau").value
    const photoFile = document.getElementById("photo").files[0]

    if (!nom || !prenom || !niveau || !photoFile) {
      alert("Veuillez remplir tous les champs")
      return
    }

    // Vérifier si l'étudiant existe déjà
    const existant = this.etudiants.find(
      (e) => e.nom.toLowerCase() === nom.toLowerCase() && e.prenom.toLowerCase() === prenom.toLowerCase(),
    )

    if (existant) {
      alert("Cet étudiant est déjà inscrit")
      return
    }

    // Convertir la photo en base64
    const reader = new FileReader()
    reader.onload = (event) => {
      const etudiant = {
        id: Date.now(),
        nom,
        prenom,
        niveau,
        photo: event.target.result,
        disponible: true,
        dateInscription: new Date().toISOString(),
      }

      this.etudiants.push(etudiant)
      this.saveData()
      this.resetForm()
      this.updateUI()

      alert("Inscription réussie !")
    }

    reader.readAsDataURL(photoFile)
  }

  previewPhoto(e) {
    const file = e.target.files[0]
    const preview = document.getElementById("photoPreview")

    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        preview.innerHTML = `<img src="${event.target.result}" alt="Aperçu">`
      }
      reader.readAsDataURL(file)
    } else {
      preview.innerHTML = ""
    }
  }

  resetForm() {
    document.getElementById("inscriptionForm").reset()
    document.getElementById("photoPreview").innerHTML = ""
  }

  afficherEtudiants() {
    const container = document.getElementById("listeEtudiants")
    const total = document.getElementById("totalEtudiants")
    const disponibles = document.getElementById("etudiantsDisponibles")

    total.textContent = this.etudiants.length
    disponibles.textContent = this.etudiants.filter((e) => e.disponible).length

    if (this.etudiants.length === 0) {
      container.innerHTML = '<p class="text-center">Aucun étudiant inscrit</p>'
      return
    }

    container.innerHTML = this.etudiants
      .map(
        (etudiant) => `
            <div class="etudiant-item ${!etudiant.disponible ? "indisponible" : ""}">
                <img src="${etudiant.photo}" alt="${etudiant.prenom} ${etudiant.nom}">
                <div class="etudiant-nom">${etudiant.prenom} ${etudiant.nom}</div>
                <div class="etudiant-niveau">${etudiant.niveau}</div>
                ${!etudiant.disponible ? '<div style="color: #dc3545; font-size: 0.8rem; margin-top: 5px;">Déjà jumelé</div>' : ""}
                <button class="btn-supprimer" data-id="${etudiant.id}">❌ Supprimer</button>
            </div>
        `,
      )
      .join("")

    // Ajouter les écouteurs d'événements pour les boutons de suppression
    document.querySelectorAll(".btn-supprimer").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const id = Number.parseInt(e.target.dataset.id)
        this.supprimerEtudiant(id)
      })
    })
  }

  updateBinomageInfo() {
    const disponibles = this.etudiants.filter((e) => e.disponible)
    document.getElementById("disponiblesPourBinomage").textContent = disponibles.length

    const btnLancer = document.getElementById("lancerBinomage")
    if (disponibles.length < 2) {
      btnLancer.disabled = true
      btnLancer.textContent = "Pas assez d'étudiants disponibles"
    } else {
      btnLancer.disabled = false
      btnLancer.textContent = "🎲 Lancer le Binômage"
    }
  }

  lancerBinomage() {
    const disponibles = this.etudiants.filter((e) => e.disponible)

    if (disponibles.length < 2) {
      alert("Il faut au moins 2 étudiants disponibles pour faire un binômage")
      return
    }

    // Trouver des paires valides (niveaux différents)
    const pairesValides = this.trouverPairesValides(disponibles)

    if (pairesValides.length === 0) {
      alert("Aucune paire valide trouvée (tous les étudiants disponibles ont le même niveau)")
      return
    }

    // Cacher le bouton et afficher le compteur
    document.getElementById("lancerBinomage").style.display = "none"
    document.getElementById("resultatBinomage").classList.add("hidden")

    this.startCountdown(() => {
      // Sélectionner une paire aléatoire
      const paireChoisie = pairesValides[Math.floor(Math.random() * pairesValides.length)]
      this.afficherResultat(paireChoisie)
    })
  }

  trouverPairesValides(etudiants) {
    const paires = []

    for (let i = 0; i < etudiants.length; i++) {
      for (let j = i + 1; j < etudiants.length; j++) {
        const etudiant1 = etudiants[i]
        const etudiant2 = etudiants[j]

        // Vérifier que les niveaux sont différents
        if (etudiant1.niveau !== etudiant2.niveau) {
          // Vérifier qu'ils n'ont pas déjà été jumelés
          const dejaJumeles = this.historique.some(
            (h) =>
              (h.etudiant1.id === etudiant1.id && h.etudiant2.id === etudiant2.id) ||
              (h.etudiant1.id === etudiant2.id && h.etudiant2.id === etudiant1.id),
          )

          if (!dejaJumeles) {
            paires.push([etudiant1, etudiant2])
          }
        }
      }
    }

    return paires
  }

  startCountdown(callback) {
    const compteur = document.getElementById("compteur")
    const compteurTexte = document.getElementById("compteurTexte")

    compteur.classList.remove("hidden")

    let count = 3
    compteurTexte.textContent = count

    const interval = setInterval(() => {
      count--
      if (count > 0) {
        compteurTexte.textContent = count
      } else {
        compteurTexte.textContent = "🎉"
        setTimeout(() => {
          compteur.classList.add("hidden")
          callback()
        }, 500)
        clearInterval(interval)
      }
    }, 1000)
  }

  afficherResultat(paire) {
    const [etudiant1, etudiant2] = paire

    // Marquer les étudiants comme non disponibles
    etudiant1.disponible = false
    etudiant2.disponible = false

    // Ajouter à l'historique
    this.historique.push({
      id: Date.now(),
      etudiant1: { ...etudiant1 },
      etudiant2: { ...etudiant2 },
      date: new Date().toISOString(),
    })

    // Afficher le résultat
    document.getElementById("etudiant1").innerHTML = `
            <img src="${etudiant1.photo}" alt="${etudiant1.prenom} ${etudiant1.nom}">
            <div class="etudiant-nom">${etudiant1.prenom} ${etudiant1.nom}</div>
            <div class="etudiant-niveau">${etudiant1.niveau}</div>
        `

    document.getElementById("etudiant2").innerHTML = `
            <img src="${etudiant2.photo}" alt="${etudiant2.prenom} ${etudiant2.nom}">
            <div class="etudiant-nom">${etudiant2.prenom} ${etudiant2.nom}</div>
            <div class="etudiant-niveau">${etudiant2.niveau}</div>
        `

    document.getElementById("resultatBinomage").classList.remove("hidden")

    this.saveData()
    this.updateUI()
  }

  resetBinomage() {
    document.getElementById("lancerBinomage").style.display = "inline-block"
    document.getElementById("resultatBinomage").classList.add("hidden")
    document.getElementById("compteur").classList.add("hidden")
    this.updateBinomageInfo()
  }

  afficherHistorique() {
    const container = document.getElementById("listeHistorique")

    if (this.historique.length === 0) {
      container.innerHTML = '<p class="text-center">Aucun binômage effectué</p>'
      return
    }

    container.innerHTML = this.historique
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map(
        (item) => `
                <div class="historique-item">
                    <div class="historique-binome">
                        <div class="historique-etudiant">
                            <img src="${item.etudiant1.photo}" alt="${item.etudiant1.prenom} ${item.etudiant1.nom}">
                            <div>
                                <div>${item.etudiant1.prenom} ${item.etudiant1.nom}</div>
                                <div style="font-size: 0.8rem; color: #666;">${item.etudiant1.niveau}</div>
                            </div>
                        </div>
                        <div style="font-size: 1.5rem; color: #4CAF50;">❤️</div>
                        <div class="historique-etudiant">
                            <img src="${item.etudiant2.photo}" alt="${item.etudiant2.prenom} ${item.etudiant2.nom}">
                            <div>
                                <div>${item.etudiant2.prenom} ${item.etudiant2.nom}</div>
                                <div style="font-size: 0.8rem; color: #666;">${item.etudiant2.niveau}</div>
                            </div>
                        </div>
                    </div>
                    <div class="historique-date">
                        ${new Date(item.date).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                    </div>
                </div>
            `,
      )
      .join("")
  }

  resetHistorique() {
    if (confirm("Êtes-vous sûr de vouloir réinitialiser tout l'historique ? Cette action est irréversible.")) {
      this.historique = []
      // Rendre tous les étudiants disponibles
      this.etudiants.forEach((e) => (e.disponible = true))
      this.saveData()
      this.updateUI()
      this.afficherHistorique()
      alert("Historique réinitialisé avec succès !")
    }
  }

  updateUI() {
    // Mettre à jour les statistiques si on est sur l'onglet étudiants
    if (document.getElementById("etudiants").classList.contains("active")) {
      this.afficherEtudiants()
    }

    // Mettre à jour les infos de binômage si on est sur l'onglet binômage
    if (document.getElementById("binomage").classList.contains("active")) {
      this.updateBinomageInfo()
    }
  }

  saveData() {
    localStorage.setItem("etudiants", JSON.stringify(this.etudiants))
    localStorage.setItem("historique", JSON.stringify(this.historique))
  }

  // Ajoutez une nouvelle méthode pour gérer la suppression d'un étudiant:
  supprimerEtudiant(id) {
    if (confirm("Êtes-vous sûr de vouloir supprimer cet étudiant ?")) {
      // Vérifier si l'étudiant est dans l'historique
      const estDansHistorique = this.historique.some((h) => h.etudiant1.id === id || h.etudiant2.id === id)

      if (estDansHistorique) {
        if (confirm("Cet étudiant apparaît dans l'historique des binômages. Supprimer également ces entrées ?")) {
          // Supprimer les entrées d'historique contenant cet étudiant
          this.historique = this.historique.filter((h) => h.etudiant1.id !== id && h.etudiant2.id !== id)
        }
      }

      // Supprimer l'étudiant
      this.etudiants = this.etudiants.filter((e) => e.id !== id)
      this.saveData()
      this.updateUI()

      // Mettre à jour l'historique si on est sur cet onglet
      if (document.getElementById("historique").classList.contains("active")) {
        this.afficherHistorique()
      }

      alert("Étudiant supprimé avec succès !")
    }
  }
}

// Initialiser l'application
document.addEventListener("DOMContentLoaded", () => {
  new BinomageApp()
})
