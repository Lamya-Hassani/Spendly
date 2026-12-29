import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import DashboardTabs from './src/navigation/DashboardTabs';

// Temporary root of feature/dashboard. At integration, the auth module's
// navigator replaces it and shows <DashboardTabs /> once the user is logged in.
export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <DashboardTabs />
    </NavigationContainer>
  );
}
