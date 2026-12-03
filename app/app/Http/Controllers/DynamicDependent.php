<?php

namespace App\Http\Controllers;

use App\Models\department;
use App\Models\designation;
use App\Models\Employee;
use App\Models\FinanceBankCash;
use App\Models\JobCandidate;
use App\Models\office_shift;
use App\Models\SupportTicket;
use App\Models\TaxType;
use App\Models\HouseType;
use App\Models\status;
use Illuminate\Http\Request;

class DynamicDependent extends Controller {

    public function fetchAllEmployeeDependent(Request $request)  {
		// dd($request->input());
        $employee_type = $request->get('employee_type');
        $designations = designation::where('employee_type_id', $employee_type)->get();
        $office_shifts = office_shift::where('employee_type_id', $employee_type)->get();
        $house_types = HouseType::where('employee_type_id', $employee_type)->get();
        $status = status::where('employee_type_id', $employee_type)->get();

        return compact('designations', 'office_shifts','status','house_types');
    }

	public function fetchDepartment(Request $request)
	{
		$value = $request->get('value');
		$dependent = $request->get('dependent');
		$data = department::whereCollege_id($value)->groupBy('department_name')->get();
		$output = '';
		foreach ($data as $row)
		{
			$output .= '<option value=' . $row->id . '>' . $row->$dependent . '</option>';
		}

		return $output;
	}

	public function fetchOfficeShifts(Request $request)
	{
		$value = $request->get('value');
		$dependent = $request->get('dependent');
		$data = office_shift::whereCollege_id($value)->groupBy('shift_name')->get();
		$output = '';
		foreach ($data as $row)
		{
			$output .= '<option value=' . $row->id . '>' . $row->$dependent . '</option>';
		}

		return $output;
	}

   

	public function fetchEmployee(Request $request)
	{
		$value = $request->get('value'); // college_id

		$data = Employee::where('college_id', $value)
			->where('is_active', 1)
			->with('namePrefix') // Load prefix relation
			->orderBy('first_name', 'asc')
			->get();

		// $output = '<option value="">Select Employee</option>';
		$output = '';


		foreach ($data as $row) {
			$prefix = $row->namePrefix->prefix_name ?? '';
			$output .= '<option value="' . $row->id . '">' . trim($prefix . ' ' . $row->first_name . ' ' . $row->last_name) . '</option>';
		}

		return $output;
	}


	public function fetchEmployeeDepartment(Request $request)
	{
		$value = $request->get('value');
		$first_name = $request->get('first_name');
		$last_name = $request->get('last_name');
		$data = Employee::where('department_id',$value)
                    ->where('is_active',1)
					->with('namePrefix') 
                    // ->where('exit_date',NULL)
                    ->get();
		$output = '';
		foreach ($data as $row)
		{
			$prefix = $row->namePrefix->prefix_name ?? ''; // Adjust field if needed
			$output .= '<option value="' . $row->id . '">' . $prefix . ' ' . $row->$first_name . ' ' . $row->$last_name . '</option>';
		}

		return $output;
	}

	public function fetchDesignationDepartment(Request $request)
	{
		$value = $request->get('value');
		$designation_name = $request->get('designation_name');
		$data = designation::wheredepartment_id($value)->groupBy('designation_name')->get();
		$output = '';

		foreach ($data as $row)
		{
			$output .= '<option value=' . $row->id . '>' . $row->$designation_name . '</option>';
		}

		return $output;
	}

	public function fetchBalance(Request $request)
	{
		$value = $request->get('value');
		$dependent = $request->get('dependent');
		$data = FinanceBankCash::whereId($value)->pluck('account_balance')->first();
		$output = '';
		$output .= '<p> (Available Balance ' . $data  .  ' )</p>';
		return $output;
	}

	public function companyEmployee(SupportTicket $ticket){
		$value = $ticket->company_id;
		$data = Employee::whereCollege_id($value)
                ->where('is_active',1)
                ->where('exit_date',NULL)
                ->get();
		$output = '';
		foreach ($data as $row)
		{
			$output .= '<option value=' . $row->id . '>' . $row->first_name . ' ' . $row->last_name . '</option>';
		}

		return $output;
	}


	public function getTaxRate(Request $request)
	{
		$value = $request->get('value');
		$qty = $request->get('qty');
		$unit_price = $request->get('unit_price');

		$data = TaxType::findorFail($value);
		$total_cost = $qty * $unit_price;
		if($data->type=='fixed')
		{
			$tax = $data->rate;
			$sub_total = $total_cost + $tax;
		}
		else {
			$tax = (($total_cost)*($data->rate/100));
			$sub_total = $total_cost + $tax;
		}

		return response()->json(['data'=>$data,'sub_total'=>$sub_total,'tax'=>$tax,'total_cost'=>$total_cost]);

	}


	public function fetchCandidate(Request $request)
	{
		$value = $request->get('value');

		$data = JobCandidate::whereJob_id($value)->groupBy('full_name')->get();
		$output = '';
		foreach ($data as $row)
		{
			$output .= '<option value=' . $row->id . '>' . $row->full_name . '</option>';
		}

		return $output;
	}

}
