import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db, googleProvider } from '../firebase';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signInWithPopup, 
    signOut, 
    onAuthStateChanged, 
    updateProfile, 
    sendPasswordResetEmail
} from 'firebase/auth';

const AuthContext = createContext();

export const useAuth = () => {
    return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);

    // Função para criar/atualizar o documento do usuário no Firestore
    const updateUserDocument = async (user) => {
        const userDocRef = doc(db, 'users', user.uid);

        const userData = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            lastLogin: new Date().toISOString(),
        };

        await setDoc(userDocRef, userData, { merge: true });
        return userData; // Retorna os dados do usuário atualizados
    };

    // Admin só altera o nome de exibição; as regras do banco impedem o resto.
    const adminUpdateUser = (uid, { displayName }) => updateDoc(doc(db, 'users', uid), { displayName });

    // Função para enviar e-mail de redefinição de senha
    const sendAdminPasswordResetEmail = (email) => {
        return sendPasswordResetEmail(auth, email);
    };


    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    await updateUserDocument(user);
                    const token = await user.getIdTokenResult();
                    setIsAdmin(token.claims.admin === true);
                } catch (error) {
                    console.error('Erro ao carregar o perfil:', error);
                    setIsAdmin(false);
                }

                setCurrentUser(user);

            } else {
                setCurrentUser(null);
                setIsAdmin(false);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    // Modificada para aceitar displayName
    const signup = async (displayName, email, password) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Atualiza o perfil do Firebase Auth com o nome
        await updateProfile(userCredential.user, { displayName });
        // Cria o documento no Firestore
        await updateUserDocument(userCredential.user);
        return userCredential;
    };

    const login = (email, password) => {
        return signInWithEmailAndPassword(auth, email, password);
    };

    const signInWithGoogle = async () => {
        const result = await signInWithPopup(auth, googleProvider);
        // Garante que o documento do usuário seja criado/atualizado no Firestore
        await updateUserDocument(result.user);
        return result;
    };

    const logout = () => {
        return signOut(auth);
    };

    const value = {
        currentUser,
        loading,
        isAdmin,
        signup,
        login,
        logout,
        signInWithGoogle,
        adminUpdateUser, // Nova função exportada
        sendAdminPasswordResetEmail, // Nova função exportada
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};