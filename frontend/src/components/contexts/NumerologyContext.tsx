import React, { createContext, useContext, useState } from 'react';

interface NumerologyContextType {
    isNumerologyModalOpen: boolean;
    openNumerologyModal: () => void;
    closeNumerologyModal: () => void;
}

const NumerologyContext = createContext<NumerologyContextType | undefined>(undefined);

export function NumerologyProvider({ children }: { children: React.ReactNode }) {
    const [isNumerologyModalOpen, setIsNumerologyModalOpen] = useState(false);

    return (
        <NumerologyContext.Provider
            value={{
                isNumerologyModalOpen,
                openNumerologyModal: () => setIsNumerologyModalOpen(true),
                closeNumerologyModal: () => setIsNumerologyModalOpen(false),
            }}
        >
            {children}
        </NumerologyContext.Provider>
    );
}

export function useNumerology() {
    const context = useContext(NumerologyContext);
    if (!context) {
        throw new Error('useNumerology must be used within NumerologyProvider');
    }
    return context;
}
