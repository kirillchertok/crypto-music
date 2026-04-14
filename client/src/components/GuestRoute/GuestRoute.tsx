import { Navigate, useLocation } from 'react-router-dom';

import type { RootState } from '../../store';
import { useAppSelector } from '../../store/hooks';

interface GuestRouteProps {
    children: React.ReactNode;
}

const GuestRoute: React.FC<GuestRouteProps> = ({ children }) => {
    const isAuthenticated = useAppSelector((state: RootState) => state.auth.isAuthenticated);
    const location = useLocation();

    if (isAuthenticated) {
        const from = location.state?.from?.pathname || '/';
        return (
            <Navigate
                to={from}
                replace
            />
        );
    }

    return <>{children}</>;
};

export default GuestRoute;

