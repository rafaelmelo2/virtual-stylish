import React, { useState, useCallback, useMemo } from 'react';
import type { Outfit, UploadedFile } from './types';
import { generateOutfitImage } from './services/geminiService';
import { SparklesIcon, InfoIcon, UserIcon } from './components/icons';

// --- Componentes Auxiliares ---

interface ImageUploaderProps {
  onFileSelect: (file: UploadedFile) => void;
  uploadedFile: UploadedFile | null;
  IconComponent: React.ElementType;
  title: string;
  description: string;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onFileSelect, uploadedFile, IconComponent, title, description }) => {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        onFileSelect({ base64: base64String, mimeType: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const inputId = useMemo(() => title.replace(/\s+/g, '-').toLowerCase(), [title]);

  return (
    <div className="w-full max-w-md mx-auto">
      <label
        htmlFor={inputId}
        className="relative flex flex-col items-center justify-center w-full h-80 bg-white border-2 border-dashed rounded-lg cursor-pointer border-slate-300 hover:border-pink-400 hover:bg-pink-50 transition-colors duration-300"
      >
        {uploadedFile ? (
          <img
            src={`data:${uploadedFile.mimeType};base64,${uploadedFile.base64}`}
            alt={title}
            className="object-contain w-full h-full p-2 rounded-lg"
          />
        ) : (
          <div className="text-center">
            <IconComponent className="w-12 h-12 mx-auto text-slate-400" />
            <p className="mt-2 text-lg font-semibold text-slate-600">{title}</p>
            <p className="text-sm text-slate-500">{description}</p>
          </div>
        )}
        <input id={inputId} type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
      </label>
    </div>
  );
};


interface OutfitCardProps {
    outfit: Outfit;
}
  
const OutfitCard: React.FC<OutfitCardProps> = ({ outfit }) => (
    <div className="w-full overflow-hidden transition-all duration-300 transform bg-white rounded-lg shadow-lg hover:shadow-2xl hover:-translate-y-1">
        <img src={outfit.imageUrl} alt={outfit.title} className="object-cover w-full h-auto aspect-square" />
        <div className="p-4">
            <h3 className="text-xl font-bold text-center text-slate-800">{outfit.title}</h3>
        </div>
    </div>
);

const Spinner: React.FC = () => (
    <div className="flex flex-col items-center justify-center gap-4 text-center">
        <div className="w-16 h-16 border-4 rounded-full border-t-pink-500 border-slate-200 animate-spin"></div>
        <p className="text-lg font-semibold text-slate-600">Criando seus looks...</p>
        <p className="text-sm text-slate-500">Isso pode levar um momento.</p>
    </div>
);


// --- Componente Principal da Aplicação ---

const App: React.FC = () => {
  const [modelFile, setModelFile] = useState<UploadedFile | null>(null);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [generatedOutfits, setGeneratedOutfits] = useState<Outfit[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const availableStyles = useMemo(() => [
    'Casual', 'Executivo', 'Noite', 
    'Esportivo', 'Minimalista', 'Boho', 
    'Vintage', 'Urbano', 'Elegante'
  ], []);

  const handleModelFileSelect = useCallback((file: UploadedFile) => {
    setModelFile(file);
    setGeneratedOutfits([]);
    setSelectedStyles([]);
    setError(null);
  }, []);

  const handleStyleSelect = useCallback((style: string) => {
    setSelectedStyles(prev => {
      const isSelected = prev.includes(style);
      if (isSelected) {
        return prev.filter(s => s !== style);
      } else {
        if (prev.length < 3) {
          return [...prev, style];
        }
        return prev;
      }
    });
  }, []);

  const handleGenerateOutfits = useCallback(async () => {
    if (!modelFile || selectedStyles.length === 0) return;

    setIsLoading(true);
    setError(null);
    setGeneratedOutfits([]);

    try {
      const generationPromises = selectedStyles.map(async (style) => {
        const prompt = `O usuário forneceu uma foto de si mesmo e quer um look no estilo '${style}'. Analise sua aparência e o contexto da foto. Gere um look completo, estiloso e moderno no estilo '${style}' que seja perfeito para a pessoa. Em seguida, sobreponha realisticamente este look completo na pessoa. É crucial manter a pose original, a forma do corpo e o fundo da foto da pessoa para criar uma prova virtual perfeita.`;
        const imageUrl = await generateOutfitImage(modelFile, prompt);
        return { title: style, imageUrl };
      });

      const results = await Promise.all(generationPromises);
      setGeneratedOutfits(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro desconhecido.");
    } finally {
      setIsLoading(false);
    }
  }, [modelFile, selectedStyles]);

  return (
    <div className="min-h-screen font-sans bg-slate-50 text-slate-800">
      <main className="container px-4 py-8 mx-auto md:py-12">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-transparent md:text-6xl bg-clip-text bg-gradient-to-r from-pink-500 to-violet-500">
            Estilista Pessoal com IA
          </h1>
          <p className="max-w-2xl mx-auto mt-4 text-lg text-slate-600">
            Envie sua foto, escolha seus estilos e deixe nossa IA criar looks incríveis e personalizados para você.
          </p>
        </header>

        <section className="p-8 mb-10 bg-white border rounded-xl shadow-sm border-slate-200">
            <h2 className="mb-6 text-2xl font-bold text-center text-slate-700">1. Envie Sua Foto</h2>
            <div className="flex justify-center">
                <ImageUploader 
                    onFileSelect={handleModelFileSelect}
                    uploadedFile={modelFile}
                    IconComponent={UserIcon}
                    title="Faça o upload de uma foto sua"
                    description="Para melhores resultados, use uma foto de corpo inteiro"
                />
            </div>
        </section>

        {modelFile && (
            <section className="p-8 mb-10 bg-white border rounded-xl shadow-sm border-slate-200">
                <h2 className="mb-2 text-2xl font-bold text-center text-slate-700">2. Escolha Seus Estilos</h2>
                <p className="mb-6 text-center text-slate-500">Selecione até 3 estilos que você gostaria de experimentar.</p>
                <div className="flex flex-wrap justify-center max-w-2xl mx-auto gap-3">
                    {availableStyles.map((style) => {
                        const isSelected = selectedStyles.includes(style);
                        return (
                        <button
                            key={style}
                            onClick={() => handleStyleSelect(style)}
                            className={`px-4 py-2 font-semibold border-2 rounded-full transition-colors duration-200 ${
                            isSelected
                                ? 'bg-pink-500 text-white border-pink-500'
                                : 'bg-white text-slate-600 border-slate-300 hover:border-pink-400 hover:text-pink-500'
                            }`}
                        >
                            {style}
                        </button>
                        );
                    })}
                </div>
            </section>
        )}

        {modelFile && selectedStyles.length > 0 && (
          <section className="mb-10 text-center">
             <h2 className="mb-6 text-2xl font-bold text-center text-slate-700">3. Gere Seus Looks</h2>
            <button
              onClick={handleGenerateOutfits}
              disabled={isLoading}
              className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white transition-all duration-300 rounded-full shadow-lg bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-600 hover:to-violet-600 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-300"
            >
              <SparklesIcon className="w-6 h-6 mr-3" />
              {isLoading ? 'Gerando...' : 'Criar Looks!'}
            </button>
          </section>
        )}
        
        <section>
          {isLoading && <Spinner />}

          {error && (
            <div className="flex items-center justify-center max-w-2xl p-4 mx-auto text-red-800 bg-red-100 border-l-4 border-red-500 rounded-md" role="alert">
                <InfoIcon className="w-6 h-6 mr-3"/>
                <div>
                    <p className="font-bold">Oops! Algo deu errado.</p>
                    <p>{error}</p>
                </div>
            </div>
          )}

          {generatedOutfits.length > 0 && (
            <div>
                 <h2 className="mb-8 text-3xl font-bold text-center text-slate-700">Seus Looks Criados por IA</h2>
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                    {generatedOutfits.map((outfit) => (
                        <OutfitCard key={outfit.title} outfit={outfit} />
                    ))}
                </div>
            </div>
          )}
        </section>
      </main>

      <footer className="py-6 mt-12 text-center text-slate-500">
          <p>&copy; {new Date().getFullYear()} Estilista Virtual. Desenvolvido com Gemini.</p>
      </footer>
    </div>
  );
};

export default App;