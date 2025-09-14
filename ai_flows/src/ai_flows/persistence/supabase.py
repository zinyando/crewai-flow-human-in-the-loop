"""
Supabase-based implementation of flow state persistence.
"""

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Union

from pydantic import BaseModel
from supabase import create_client, Client

from crewai.flow.persistence.base import FlowPersistence


class SupabaseFlowPersistence(FlowPersistence):
    """Supabase-based implementation of flow state persistence.

    This class provides a cloud-based persistence implementation using Supabase.
    It's suitable for production use cases requiring scalability and reliability.
    """

    def __init__(
        self,
        supabase_url: Optional[str] = None,
        supabase_key: Optional[str] = None,
        table_name: str = "flow_states",
    ):
        """Initialize Supabase persistence.

        Args:
            supabase_url: Supabase project URL. If not provided, uses SUPABASE_URL env var.
            supabase_key: Supabase service role key. If not provided, uses SUPABASE_SERVICE_ROLE_KEY env var.
            table_name: Name of the table to store flow states. Defaults to 'flow_states'.

        Raises:
            ValueError: If Supabase URL or key is not provided
        """
        self.supabase_url = supabase_url or os.getenv("SUPABASE_URL")
        self.supabase_key = supabase_key or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        self.table_name = table_name

        if not self.supabase_url:
            raise ValueError(
                "Supabase URL must be provided either as parameter or SUPABASE_URL environment variable"
            )

        if not self.supabase_key:
            raise ValueError(
                "Supabase key must be provided either as parameter or SUPABASE_SERVICE_ROLE_KEY environment variable"
            )

        self.supabase: Client = create_client(self.supabase_url, self.supabase_key)
        self.init_table()

    def init_table(self) -> None:
        """Create the necessary table if it doesn't exist.

        Note: This requires the table to be created manually in Supabase or via SQL.
        The table should have the following structure:

        CREATE TABLE flow_states (
            id BIGSERIAL PRIMARY KEY,
            flow_uuid TEXT NOT NULL,
            method_name TEXT NOT NULL,
            timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            state_json JSONB NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE INDEX idx_flow_states_uuid ON flow_states(flow_uuid);
        CREATE INDEX idx_flow_states_timestamp ON flow_states(timestamp);
        """
        # Supabase tables need to be created via the dashboard or SQL
        # This method serves as documentation for the required schema
        pass

    def save_state(
        self,
        flow_uuid: str,
        method_name: str,
        state_data: Union[Dict[str, Any], BaseModel],
    ) -> None:
        """Save the current flow state to Supabase.

        Args:
            flow_uuid: Unique identifier for the flow instance
            method_name: Name of the method that just completed
            state_data: Current state data (either dict or Pydantic model)

        Raises:
            Exception: If the save operation fails
        """
        # Convert state_data to dict, handling both Pydantic and dict cases
        if isinstance(state_data, BaseModel):
            state_dict = state_data.model_dump()
        elif isinstance(state_data, dict):
            state_dict = state_data
        else:
            raise ValueError(
                f"state_data must be either a Pydantic BaseModel or dict, got {type(state_data)}"
            )

        # Prepare the data for insertion
        insert_data = {
            "flow_uuid": flow_uuid,
            "method_name": method_name,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "state_json": state_dict,  # Supabase handles JSON serialization automatically
        }

        try:
            # Insert into Supabase table
            response = (
                self.supabase.table(self.table_name).insert(insert_data).execute()
            )

            # Check for errors using the correct Supabase client pattern
            # Based on the memory, we should avoid using response.status_code
            if hasattr(response, "error") and response.error:
                raise Exception(f"Supabase error: {response.error}")

            # Verify data was inserted
            if not response.data:
                raise Exception("No data returned from insert operation")

        except Exception as e:
            raise Exception(f"Failed to save flow state: {str(e)}")

    def load_state(self, flow_uuid: str) -> Optional[Dict[str, Any]]:
        """Load the most recent state for a given flow UUID.

        Args:
            flow_uuid: Unique identifier for the flow instance

        Returns:
            The most recent state as a dictionary, or None if no state exists

        Raises:
            Exception: If the load operation fails
        """
        try:
            # Query for the most recent state for this flow UUID
            response = (
                self.supabase.table(self.table_name)
                .select("state_json")
                .eq("flow_uuid", flow_uuid)
                .order("timestamp", desc=True)
                .limit(1)
                .execute()
            )

            # Check for errors using the correct Supabase client pattern
            if hasattr(response, "error") and response.error:
                raise Exception(f"Supabase error: {response.error}")

            # Return the state if found
            if response.data and len(response.data) > 0:
                return response.data[0]["state_json"]

            return None

        except Exception as e:
            raise Exception(f"Failed to load flow state: {str(e)}")
