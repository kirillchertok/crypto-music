import { Navigate, useLocation } from 'react-router-dom';

import type { RootState } from '../../store';
import { useAppSelector } from '../../store/hooks';

interface RequireAdminProps {
    children: React.ReactNode;
}

const RequireAdmin: React.FC<RequireAdminProps> = ({ children }) => {
    const { isAuthenticated, user } = useAppSelector((state: RootState) => state.auth);
    const location = useLocation();

    if (!isAuthenticated) {
        return (
            <Navigate
                to='/login'
                state={{ from: location }}
                replace
            />
        );
    }

    if (user?.role !== 'ADMIN') {
        return (
            <Navigate
                to='/'
                replace
            />
        );
    }

    return <>{children}</>;
};

export default RequireAdmin;
