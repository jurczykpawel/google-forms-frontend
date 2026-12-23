// Konfiguracja formularza
const formConfig = {
    // Tytuł i opis formularza
    title: "Skontaktuj się z nami",
    description: "Wypełnij formularz, a odezwiemy się tak szybko, jak to możliwe.",

    // URL do Google Forms (format: https://docs.google.com/forms/d/e/FORM_ID/formResponse)
    // Zmień poniższy URL na swój własny z Google Forms
    googleFormUrl: "https://docs.google.com/forms/d/e/YOUR_FORM_ID/formResponse",

    // Definicja pól formularza
    // Każde pole musi mieć:
    // - type: typ pola (text, email, tel, date, time, textarea, select, radio, checkbox, linear-scale)
    // - label: etykieta pola
    // - name: nazwa pola (musi odpowiadać entry w Google Forms, np. "entry.123456789")
    // - required: czy pole jest wymagane (true/false)
    // - placeholder: placeholder (opcjonalnie dla text, email, tel, textarea)
    // - options: opcje dla select, radio, checkbox (opcjonalnie)
    // - min, max: zakres dla linear-scale (opcjonalnie, domyślnie 1-5)
    // - minLabel, maxLabel: etykiety dla linear-scale (opcjonalnie)

    fields: [
        {
            type: "text",
            label: "Imię i nazwisko",
            name: "entry.123456789",  // Zmień na właściwe entry ID z Google Forms
            required: true,
            placeholder: "Jan Kowalski"
        },
        {
            type: "email",
            label: "Adres email",
            name: "entry.987654321",  // Zmień na właściwe entry ID z Google Forms
            required: true,
            placeholder: "jan.kowalski@example.com"
        },
        {
            type: "tel",
            label: "Numer telefonu",
            name: "entry.555555555",  // Zmień na właściwe entry ID z Google Forms
            required: false,
            placeholder: "+48 123 456 789"
        },
        {
            type: "select",
            label: "Temat zapytania",
            name: "entry.111111111",  // Zmień na właściwe entry ID z Google Forms
            required: true,
            options: [
                { value: "", label: "Wybierz temat..." },
                { value: "Pytanie ogólne", label: "Pytanie ogólne" },
                { value: "Wsparcie techniczne", label: "Wsparcie techniczne" },
                { value: "Współpraca", label: "Współpraca" },
                { value: "Inne", label: "Inne" }
            ]
        },
        {
            type: "textarea",
            label: "Wiadomość",
            name: "entry.222222222",  // Zmień na właściwe entry ID z Google Forms
            required: true,
            placeholder: "Opisz swoją sprawę..."
        },
        {
            type: "date",
            label: "Preferowana data kontaktu",
            name: "entry.777777777",  // Zmień na właściwe entry ID z Google Forms
            required: false
        },
        {
            type: "time",
            label: "Preferowana godzina kontaktu",
            name: "entry.888888888",  // Zmień na właściwe entry ID z Google Forms
            required: false
        },
        {
            type: "linear-scale",
            label: "Jak oceniasz naszą stronę?",
            name: "entry.999999999",  // Zmień na właściwe entry ID z Google Forms
            required: false,
            min: 1,
            max: 5,
            minLabel: "Bardzo słabo",
            maxLabel: "Bardzo dobrze"
        },
        {
            type: "radio",
            label: "Preferowana forma kontaktu",
            name: "entry.333333333",  // Zmień na właściwe entry ID z Google Forms
            required: false,
            options: [
                { value: "Email", label: "Email" },
                { value: "Telefon", label: "Telefon" }
            ]
        },
        {
            type: "checkbox",
            label: "Zainteresowania",
            name: "entry.444444444",  // Zmień na właściwe entry ID z Google Forms
            required: false,
            options: [
                { value: "Newsletter", label: "Chcę otrzymywać newsletter" },
                { value: "Promocje", label: "Chcę otrzymywać informacje o promocjach" },
                { value: "Blog", label: "Chcę otrzymywać powiadomienia o nowych wpisach na blogu" }
            ]
        }
    ],

    // Komunikaty sukcesu i błędu
    messages: {
        success: {
            title: "Dziękujemy!",
            description: "Twoja odpowiedź została wysłana."
        },
        error: {
            title: "Ups! Coś poszło nie tak",
            description: "Spróbuj ponownie za chwilę."
        }
    }
};
