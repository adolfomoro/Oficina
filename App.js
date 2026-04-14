import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './src/screens/HomeScreen';
import CreateOrderScreen from './src/screens/CreateOrderScreen';
import SearchOrdersScreen from './src/screens/SearchOrdersScreen';
import AllOrdersScreen from './src/screens/AllOrdersScreen';
import EditOrderScreen from './src/screens/EditOrderScreen';
import ManagePaymentsScreen from './src/screens/ManagePaymentsScreen';
import PlateScannerScreen from './src/screens/PlateScannerScreen';
import { initializeDatabase } from './src/database/db';

const Stack = createNativeStackNavigator();

export default function App() {
    React.useEffect(() => {
        initializeDatabase();
    }, []);

    return (
        <NavigationContainer>
            <Stack.Navigator
                initialRouteName="Home"
                screenOptions={{
                    headerTitleAlign: 'center',
                    headerStyle: { backgroundColor: '#0b2239' },
                    headerTintColor: '#ffffff',
                    contentStyle: { backgroundColor: '#eef3f8' },
                }}
            >
                <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Oficina' }} />
                <Stack.Screen
                    name="CreateOrder"
                    component={CreateOrderScreen}
                    options={{ title: 'Criar Ordem de Servico' }}
                />
                <Stack.Screen
                    name="SearchOrders"
                    component={SearchOrdersScreen}
                    options={{ title: 'Consultar Ordens' }}
                />
                <Stack.Screen
                    name="AllOrders"
                    component={AllOrdersScreen}
                    options={{ title: 'Todas as Ordens' }}
                />
                <Stack.Screen
                    name="EditOrder"
                    component={EditOrderScreen}
                    options={{ title: 'Editar Ordem' }}
                />
                <Stack.Screen
                    name="ManagePayments"
                    component={ManagePaymentsScreen}
                    options={{ title: 'Pagamentos da OS' }}
                />
                <Stack.Screen
                    name="PlateScanner"
                    component={PlateScannerScreen}
                    options={{ title: 'Scanner de Placa' }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
