pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const fileInput = document.querySelector("#fileInput");
const uploadLabel = document.querySelector("#uploadLabel");
const statusEl = document.querySelector("#status");

const btnRead = document.querySelector("#btnRead");
const btnPause = document.querySelector("#btnPause");
const btnRestart = document.querySelector("#btnRestart");
const btnStop = document.querySelector("#btnStop");

let textChunks = [];
let currentIndex = 0;
let isPaused = false;

// Load and Parse PDF

fileInput.onchange = async ()=> {

    if(!fileInput.files.length) return;

    stopSpeech();

    statusEl.textContent = "Extracting PDF text...";
    uploadLabel.textContent = `📄 ${fileInput.files[0].name}`;

    try{
        const arrayBuffer = await fileInput.files[0].arrayBuffer();
        const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
        let fullText = "";
        
        for (let i = 1; i <= pdf.numPages; i++){
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str).join(" ");
        }

        textChunks = fullText.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
        currentIndex = 0;
        isPaused = false;

        if (textChunks.length > 0){
            statusEl.textContent = `Loaded! Ready to read ${pdf.numPages} pages.`;
        }else{
            statusEl.textContent = "No readable text found in PDF.";
        }

    } catch(err){
        statusEl.textContent = "Error reading PDF file.";
    }

};

// Core Speech function

function speak(){
    if (currentIndex >= textChunks.length) {
        statusEl.textContent = "Finished reading! ✓";
        isPaused = false;
        return;
    }

    const speech = new SpeechSynthesisUtterance(textChunks[currentIndex]);
    speech.rate = 1;

    speech.onend = ()=> {
        if (!isPaused && speechSynthesis.speaking === false){
            currentIndex++;
            speak();
        }
    };

    speech.onerror = () =>{
        statusEl.textContent= "Speech engine error.";
    };

    speechSynthesis.speak(speech);
}

// Play / Resume

btnRead.onclick = () => {
    if (!textChunks.length) {
        statusEl.textContent = "Please select a valid PDF first!";
        return;
    }

    if (speechSynthesis.paused) {
        speechSynthesis.resume();
        isPaused = false;
        statusEl.textContent = "Reading resumed...";
    } else if (!speechSynthesis.speaking) {
        isPaused = false;
        speak();
        statusEl.textContent = "Reading...";
    }
};

// Pause

btnPause.onclick = () => {
    if (speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        isPaused = true;
        statusEl.textContent = "Reading paused.";
    }
};

// btnStart

btnRestart.onclick = () =>{

    if (!textChunks.length) return;
    speechSynthesis.cancel();
    currentIndex = 0;
    isPaused = false;
    speak();
    statusEl.textContent = "Restarted from biginning...";

};

// Stop

function stopSpeech() {
    speechSynthesis.cancel();
    currentIndex = 0;
    isPaused = false;
}

btnStop.onclick = () => {
    stopSpeech();
    statusEl.textContent = "reading stopped.";
}